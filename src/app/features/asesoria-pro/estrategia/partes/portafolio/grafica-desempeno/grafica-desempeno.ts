import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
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
import { fmtFecha } from '../../../logica/portafolios/formato';
import {
  ALTO_GRAFICA,
  geometriaHistorica,
  indiceCercano,
  posicionTooltip,
} from '../../alternativas/grafica-historica/geometria';

/** Ancho del eje vertical (etiquetas «110») */
const ANCHO_EJE = 40;

/**
 * Gráfica comparativa de «Desempeño de los portafolios», como la de portafolios del Monitor del cliente: una línea por
 * portafolio con la variación de su valor de unidad en el periodo, leyenda que muestra u oculta cada uno, cursor y
 * tooltip con el valor de cada línea. Usa la geometría de la gráfica histórica de Alternativas.
 */
@Component({
  selector: 'nc-es-grafica-desempeno',
  templateUrl: './grafica-desempeno.html',
  styleUrl: './grafica-desempeno.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GraficaDesempeno {
  /** Las filas de la tabla del periodo (mismo orden y mismos colores) */
  readonly filas = input.required<readonly SerieGrafica[]>();
  readonly titulo = input(TITULO_GRAFICA_DESEMPENO);
  readonly nota = input(NOTA_GRAFICA_DESEMPENO);

  protected readonly ayudaLeyenda = AYUDA_LEYENDA_DESEMPENO;
  protected readonly alto = ALTO_GRAFICA;
  protected readonly fmtFecha = fmtFecha;
  protected readonly fmtEje = fmtEjeVariacion;

  private readonly ancho = signal(0);
  protected readonly activo = signal<{ i: number; x: number; y: number } | null>(null);
  /** Portafolios ocultos desde la leyenda */
  protected readonly ocultos = signal<ReadonlySet<string>>(new Set());

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly tip = viewChild<ElementRef<HTMLElement>>('tip');
  private readonly tamTip = signal({ w: 192, h: 76 });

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
  protected readonly filaActiva = computed(() => {
    const a = this.activo();
    const f = a ? this.datos()[a.i] : undefined;
    if (!a || !f) return null;
    return {
      fecha: String(f['fecha']),
      valores: this.visibles()
        .flatMap((l) => {
          const v = f[l.id];
          return typeof v === 'number' ? [{ ...l, v, texto: fmtVariacion(v) }] : [];
        })
        .sort((a, b) => b.v - a.v),
    };
  });
  protected readonly posTip = computed(() => {
    const a = this.activo();
    const g = this.g();
    if (!a || !g) return null;
    const { w, h } = this.tamTip();
    return posicionTooltip(g, a.x, a.y, w, h);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.host.nativeElement;
      const medir = () => this.ancho.set(el.clientWidth);
      medir();
      if (typeof ResizeObserver === 'undefined') return;
      const obs = new ResizeObserver(medir);
      obs.observe(el);
      destroyRef.onDestroy(() => obs.disconnect());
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
