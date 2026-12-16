import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  AYUDA_LEYENDA_DESEMPENO,
  colorPortafolio,
  filasDesempeno,
  fmtEjeVariacion,
  fmtVariacion,
  type LineaDesempeno,
  type SerieGrafica,
  NOTA_GRAFICA_DESEMPENO,
  sinCodigo,
  TITULO_GRAFICA_DESEMPENO,
} from '../../../logica/estrategia/grafica-desempeno';
import { fmtMesEjeHistorico } from '../../../logica/estrategia/grafica-historica';
import {
  detalleMovimiento,
  ETIQUETA_MOVIMIENTO,
  ETIQUETA_MOVIMIENTO_UNO,
  etiquetaInterruptor,
  etiquetaMarca,
  marcasDe,
  movimientosDelDia,
  posicionBurbuja,
  radioToque,
  tamanoMarca,
  TEXTOS_MARCAS,
  type TipoMovimiento,
  tiposPresentes,
  tituloBurbuja,
  VERBOS_MOVIMIENTO,
} from '../../../logica/estrategia/marcas-movimiento';
import {
  fmtFecha,
  fmtPct,
  fmtPesos,
  fmtUnidades,
  fmtValorUnidad,
} from '../../../logica/portafolios/formato';
import { NgTemplateOutlet } from '@angular/common';
import {
  ALTO_GRAFICA,
  geometriaHistorica,
  indiceCercano,
  posicionTooltip,
} from '../../alternativas/grafica-historica/geometria';

/** Ancho del eje vertical (etiquetas «110») */
const ANCHO_EJE = 40;
/** Por debajo de este ancho de pantalla las marcas son las del celular (useIsMobile de Lovable) */
const ANCHO_MOVIL = 768;

/**
 * Gráfica comparativa de «Desempeño de los portafolios», como la de portafolios del Monitor del cliente: una línea por
 * portafolio con la variación de su valor de unidad en el periodo, leyenda que muestra u oculta cada uno, cursor y
 * tooltip con el valor de cada línea. Usa la geometría de la gráfica histórica de Alternativas. Si las filas traen sus
 * aportes y retiros, cada línea lleva sus marcas como en el Monitor: se encienden o apagan por tipo y al tocar una sale
 * una burbuja con el detalle de la transacción (una a la vez).
 */
@Component({
  selector: 'nc-es-grafica-desempeno',
  imports: [NgTemplateOutlet],
  templateUrl: './grafica-desempeno.html',
  styleUrl: './grafica-desempeno.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GraficaDesempeno {
  /** Las filas de la tabla del periodo (mismo orden y mismos colores) */
  readonly filas = input.required<readonly SerieGrafica[]>();
  readonly titulo = input(TITULO_GRAFICA_DESEMPENO);
  readonly nota = input(NOTA_GRAFICA_DESEMPENO);
  /** El nombre de cada contrato por número (la burbuja los separa cuando el portafolio está en varios) */
  readonly nombresContratos = input<Readonly<Record<string, string>>>({});

  protected readonly ayudaLeyenda = AYUDA_LEYENDA_DESEMPENO;
  protected readonly alto = ALTO_GRAFICA;
  protected readonly fmtFecha = fmtFecha;
  protected readonly fmtEje = fmtEjeVariacion;
  protected readonly fmtPesos = fmtPesos;
  protected readonly fmtPct = fmtPct;
  protected readonly fmtUnidades = fmtUnidades;
  protected readonly fmtValorUnidad = fmtValorUnidad;
  protected readonly textosMarcas = TEXTOS_MARCAS;
  protected readonly etiquetaTipo = ETIQUETA_MOVIMIENTO;
  protected readonly etiquetaTipoUno = ETIQUETA_MOVIMIENTO_UNO;
  protected readonly etiquetaInterruptor = etiquetaInterruptor;
  protected readonly radioToque = radioToque;
  protected readonly max = Math.max;

  private readonly ancho = signal(0);
  protected readonly activo = signal<{ i: number; x: number; y: number } | null>(null);
  /** Portafolios ocultos desde la leyenda */
  protected readonly ocultos = signal<ReadonlySet<string>>(new Set());

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly tip = viewChild<ElementRef<HTMLElement>>('tip');
  private readonly burbujaEl = viewChild<ElementRef<HTMLElement>>('burbuja');
  private readonly tamTip = signal({ w: 192, h: 76 });
  private readonly movil = signal(false);
  /** Los tipos de movimiento que se marcan (los dos, de entrada, como en el Monitor) */
  protected readonly tipos = signal<ReadonlySet<TipoMovimiento>>(new Set(['aporte', 'retiro']));
  /** La marca de la burbuja abierta («portafolio:fecha:tipo»); una a la vez */
  protected readonly elegida = signal<string | null>(null);

  protected readonly lineas = computed<LineaDesempeno[]>(() =>
    this.filas()
      .filter((f) => f.serie.length > 1)
      .map((f, i) => ({
        id: f.id,
        nombre: sinCodigo(f.nombre),
        color: f.color ?? colorPortafolio(i),
        destacada: f.destacada,
        punteada: f.punteada,
      })),
  );
  protected readonly visibles = computed(() => this.lineas().filter((l) => !this.ocultos().has(l.id)));
  protected readonly datos = computed(() =>
    filasDesempeno(this.filas().filter((f) => f.serie.length > 1)),
  );
  protected readonly g = computed(() =>
    geometriaHistorica(
      this.datos(),
      this.visibles().map((l) => l.id),
      this.ancho(),
      ANCHO_EJE,
      fmtMesEjeHistorico,
    ),
  );
  /** La y de la línea de referencia en 100 (interpolada entre las marcas del eje, que son lineales) */
  protected readonly y100 = computed(() => {
    const m = this.g()?.marcasY ?? [];
    const a = m[0];
    const b = m.at(-1);
    if (!a || !b || a.valor === b.valor) return null;
    return a.y + ((100 - a.valor) * (b.y - a.y)) / (b.valor - a.valor);
  });
  /** Las líneas con su nombre corto y sus movimientos (también las ocultas: la burbuja cuenta todo el contrato) */
  private readonly conMovimientos = computed(() => {
    const porId = new Map(this.filas().map((f) => [f.id, f.movimientos]));
    return this.lineas().map((l) => ({ ...l, movimientos: porId.get(l.id) }));
  });
  private readonly visiblesConMovimientos = computed(() =>
    this.conMovimientos().filter((l) => !this.ocultos().has(l.id)),
  );
  /** Los interruptores de la leyenda: solo los tipos que hubo en el periodo */
  protected readonly presentes = computed(() => tiposPresentes(this.conMovimientos()));
  private readonly marcas = computed(() =>
    marcasDe(this.visiblesConMovimientos(), this.datos(), this.tipos()),
  );
  protected readonly tam = computed(() => tamanoMarca(this.marcas().length, this.movil()));
  /** Cada marca en pantalla: sobre su línea, ese día */
  protected readonly puntos = computed(() => {
    const g = this.g();
    const m = g?.marcasY ?? [];
    const a = m[0];
    const b = m.at(-1);
    if (!g || !a || !b || a.valor === b.valor) return [];
    const yDe = (v: number) => a.y + ((v - a.valor) * (b.y - a.y)) / (b.valor - a.valor);
    const nombres = new Map(this.lineas().map((l) => [l.id, l.nombre]));
    return this.marcas().map((x) => ({
      ...x,
      x: g.xs[x.i] ?? 0,
      y: yDe(x.valor),
      color: `var(--mov-${x.tipo})`,
      etiqueta: etiquetaMarca(x.tipo, x.fecha, nombres.get(x.id) ?? x.id),
    }));
  });
  /** La burbuja abierta: su marca sigue a la vista y el día tuvo algo que contar */
  protected readonly burbuja = computed(() => {
    const clave = this.elegida();
    const p = clave ? this.puntos().find((x) => x.clave === clave) : undefined;
    if (!p) return null;
    const d = detalleMovimiento(this.conMovimientos(), p.id, p.fecha, p.tipo);
    if (!d) return null;
    return {
      d,
      tipo: p.tipo,
      color: p.color,
      titulo: tituloBurbuja(p.tipo, p.fecha),
      v: VERBOS_MOVIMIENTO[p.tipo],
      varios: d.contratos.length > 1,
      pos: posicionBurbuja(p.x, p.y, this.ancho(), ALTO_GRAFICA),
    };
  });
  protected readonly filaActiva = computed(() => {
    const a = this.activo();
    const f = a ? this.datos()[a.i] : undefined;
    if (!a || !f) return null;
    const fecha = String(f['fecha']);
    return {
      fecha,
      valores: this.visibles()
        .flatMap((l) => {
          const v = f[l.id];
          return typeof v === 'number' ? [{ ...l, v, texto: fmtVariacion(v) }] : [];
        })
        .sort((a, b) => b.v - a.v),
      movimientos: movimientosDelDia(this.visiblesConMovimientos(), fecha, this.tipos()),
    };
  });
  /** Con la burbuja de una marca abierta no se dibuja el tooltip: una sola burbuja a la vez */
  protected readonly posTip = computed(() => {
    const a = this.activo();
    const g = this.g();
    if (!a || !g || this.burbuja()) return null;
    const { w, h } = this.tamTip();
    return posicionTooltip(g, a.x, a.y, w, h);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    const doc = inject(DOCUMENT);
    afterNextRender(() => {
      const el = this.host.nativeElement;
      const medir = () => {
        this.ancho.set(el.clientWidth);
        this.movil.set((doc.defaultView?.innerWidth ?? ANCHO_MOVIL) < ANCHO_MOVIL);
      };
      medir();
      if (typeof ResizeObserver === 'undefined') return;
      const obs = new ResizeObserver(medir);
      obs.observe(el);
      destroyRef.onDestroy(() => obs.disconnect());
    });
    // La burbuja se cierra al tocar fuera de ella o con Esc (antes que un diálogo que la contenga)
    const fuera = (e: PointerEvent) => {
      const b = this.burbujaEl()?.nativeElement;
      if (this.elegida() !== null && b && !b.contains(e.target as Node)) this.cerrar();
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || this.elegida() === null) return;
      e.stopPropagation();
      this.cerrar();
    };
    doc.addEventListener('pointerdown', fuera);
    doc.defaultView?.addEventListener('keydown', tecla, true);
    destroyRef.onDestroy(() => {
      doc.removeEventListener('pointerdown', fuera);
      doc.defaultView?.removeEventListener('keydown', tecla, true);
    });
    // Al abrirse, la burbuja toma el foco
    let enfocada: string | null = null;
    afterRenderEffect(() => {
      const clave = this.burbuja() ? this.elegida() : null;
      if (clave && clave !== enfocada) this.burbujaEl()?.nativeElement.focus();
      enfocada = clave;
    });
    afterRenderEffect(() => {
      this.activo();
      const el = this.tip()?.nativeElement;
      if (!el) return;
      const t = untracked(this.tamTip);
      if (el.offsetWidth !== t.w || el.offsetHeight !== t.h)
        this.tamTip.set({ w: el.offsetWidth, h: el.offsetHeight });
    });
  }

  /** Muestra u oculta un portafolio; siempre queda al menos uno */
  protected alternar(id: string): void {
    const s = new Set(this.ocultos());
    if (s.has(id)) s.delete(id);
    else if (this.visibles().length > 1) s.add(id);
    this.ocultos.set(s);
  }

  /** Enciende o apaga las marcas de un tipo */
  protected alternarTipo(t: TipoMovimiento): void {
    const s = new Set(this.tipos());
    if (s.has(t)) s.delete(t);
    else s.add(t);
    this.tipos.set(s);
  }

  /** Abre la burbuja de una marca (clic, Enter o espacio) */
  protected abrir(clave: string, e: Event): void {
    e.stopPropagation();
    e.preventDefault();
    this.elegida.set(clave);
  }

  protected cerrar(): void {
    this.elegida.set(null);
  }

  /** El nombre del contrato en la burbuja (cuando el portafolio está en varios) */
  protected nombreContrato(numero: string): string {
    return this.nombresContratos()[numero] ?? `Contrato ${numero}`;
  }

  protected etiquetaX(i: number): string {
    return fmtMesEjeHistorico(String(this.datos()[i]?.['fecha'] ?? ''));
  }

  protected mover(e: PointerEvent): void {
    const g = this.g();
    const svg = e.currentTarget as SVGSVGElement | null;
    if (!g || !svg) return;
    const r = svg.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (x < g.x0 || x > g.x1 || y < g.y0 || y > g.y1) {
      this.activo.set(null);
      return;
    }
    const i = indiceCercano(g, x);
    this.activo.set({ i, x: g.xs[i] ?? x, y });
  }

  protected salir(): void {
    this.activo.set(null);
  }
}
