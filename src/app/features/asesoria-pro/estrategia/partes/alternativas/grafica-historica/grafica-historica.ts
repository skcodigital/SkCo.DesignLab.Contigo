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
import { Aviso } from '../../../piezas/aviso/aviso';
import { Cargando } from '../../../piezas/cargando/cargando';
import { Fuente } from '../../../piezas/fuente/fuente';
import type { LineaComparada } from '../../../logica/estrategia/comparacion';
import {
  anchoEjeHistorico,
  ARIA_LINEAS,
  ARIA_VISTA_HISTORICA,
  avisoHistorico,
  CONSULTANDO_HISTORICO,
  datosHistoricos,
  fmtMesEjeHistorico,
  formatoEjeHistorico,
  formatoHistorico,
  FUENTE_HISTORICA,
  notaHistorica,
  PREFIJO_FUENTE_HISTORICA,
  SIN_MOVIL,
  TITULO_HISTORICA,
  TOOLTIP_MOVIL,
  trazoLeyenda,
  trazoLinea,
  VISTAS_HISTORICA,
  type VistaHistorica,
} from '../../../logica/estrategia/grafica-historica';
import type { DatosHistoricos } from '../../../logica/estrategia/historicos';
import { fmtFecha } from '../../../logica/portafolios/formato';
import { ALTO_GRAFICA, geometriaHistorica, indiceCercano, posicionTooltip } from './geometria';

/** El punto bajo el puntero: la fila, su x y la y del puntero */
interface Activo {
  i: number;
  x: number;
  y: number;
}

/**
 * Gráfica histórica de las distribuciones que se comparan (GraficaHistorica de Wealth Navigator): cómo se habría
 * comportado cada una con los valores de unidad de sus portafolios, en base 100 con rebalanceo mensual o su
 * rentabilidad móvil a 12 meses. Lee la misma simulación que la volatilidad y las métricas. No es una proyección ni
 * una recomendación.
 */
@Component({
  selector: 'nc-es-grafica-historica',
  imports: [Aviso, Cargando, Fuente],
  templateUrl: './grafica-historica.html',
  styleUrl: './grafica-historica.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GraficaHistorica {
  readonly lineas = input.required<readonly LineaComparada[]>();
  /** La simulación de las líneas en la ventana elegida */
  readonly h = input.required<DatosHistoricos>();
  /** Con las demoras del prototipo, mientras llega el valor de unidad de los portafolios */
  readonly consultando = input(false);
  /** Nombre de cada portafolio (id en mayúsculas), para decir cuál limita el inicio */
  readonly nombres = input.required<(id: string) => string>();

  protected readonly vistas = VISTAS_HISTORICA;
  protected readonly consultandoTexto = CONSULTANDO_HISTORICO;
  protected readonly titulo = TITULO_HISTORICA;
  protected readonly ariaVista = ARIA_VISTA_HISTORICA;
  protected readonly ariaLineas = ARIA_LINEAS;
  protected readonly sinMovil = SIN_MOVIL;
  protected readonly tooltipMovil = TOOLTIP_MOVIL;
  protected readonly fuente = FUENTE_HISTORICA;
  protected readonly prefijoFuente = PREFIJO_FUENTE_HISTORICA;
  protected readonly alto = ALTO_GRAFICA;
  protected readonly trazoLeyenda = trazoLeyenda;
  protected readonly trazoLinea = trazoLinea;
  protected readonly fmtFecha = fmtFecha;

  protected readonly vista = signal<VistaHistorica>('valor');
  private readonly ancho = signal(0);
  protected readonly activo = signal<Activo | null>(null);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly tip = viewChild<ElementRef<HTMLElement>>('tip');
  /** Tamaño de la caja del tooltip (se mide al pintarla; al principio, el mínimo) */
  private readonly tamTip = signal({ w: 192, h: 76 });

  private readonly datos = computed(() => datosHistoricos(this.h().alineados));
  protected readonly mostrados = computed(() =>
    this.vista() === 'valor' ? this.datos().valor : this.datos().movil,
  );
  protected readonly aviso = computed(() =>
    avisoHistorico(this.h(), this.datos().valor.length, this.nombres()),
  );
  protected readonly nota = computed(() => {
    const a = this.h().alineados;
    return a ? notaHistorica(a, this.vista(), this.nombres()) : '';
  });
  protected readonly anchoEje = computed(() => anchoEjeHistorico(this.vista()));
  protected readonly g = computed(() =>
    geometriaHistorica(
      this.mostrados(),
      this.lineas().map((l) => l.id),
      this.ancho(),
      this.anchoEje(),
      fmtMesEjeHistorico,
    ),
  );
  /** La fila del tooltip, con el valor de cada línea */
  protected readonly filaActiva = computed(() => {
    const a = this.activo();
    const f = a ? this.mostrados()[a.i] : undefined;
    if (!a || !f) return null;
    return {
      fecha: String(f['fecha']),
      valores: this.lineas().flatMap((l) => {
        const v = f[l.id];
        return typeof v === 'number'
          ? [
              {
                id: l.id,
                nombre: l.nombre,
                color: l.color,
                texto: formatoHistorico(this.vista(), v),
              },
            ]
          : [];
      }),
    };
  });

  /** Esquina superior izquierda de la caja del tooltip */
  protected readonly posTip = computed(() => {
    const a = this.activo();
    const g = this.g();
    if (!a || !g) return null;
    const { w, h } = this.tamTip();
    return posicionTooltip(g, a.x, a.y, w, h);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // La gráfica ocupa todo el ancho del componente: se mide el host
    afterNextRender(() => {
      const el = this.host.nativeElement;
      const medir = () => this.ancho.set(el.clientWidth);
      medir();
      if (typeof ResizeObserver === 'undefined') return;
      const obs = new ResizeObserver(medir);
      obs.observe(el);
      destroyRef.onDestroy(() => obs.disconnect());
    });
    // La caja del tooltip se mide al pintarla, para ponerla al otro lado si no cabe
    afterRenderEffect(() => {
      this.activo();
      const el = this.tip()?.nativeElement;
      if (!el) return;
      const t = untracked(this.tamTip);
      if (el.offsetWidth !== t.w || el.offsetHeight !== t.h)
        this.tamTip.set({ w: el.offsetWidth, h: el.offsetHeight });
    });
  }

  protected elegirVista(v: VistaHistorica): void {
    this.vista.set(v);
    this.activo.set(null);
  }

  protected etiquetaY(v: number): string {
    return formatoEjeHistorico(this.vista(), v);
  }

  protected etiquetaX(i: number): string {
    return fmtMesEjeHistorico(String(this.mostrados()[i]?.['fecha'] ?? ''));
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
