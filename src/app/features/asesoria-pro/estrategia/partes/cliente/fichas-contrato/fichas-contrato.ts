import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Icono } from '../../../../components/icono/icono';
import {
  AYUDA_DIVERSIFICACION,
  clasesConPeso,
  ETIQUETA_DIVERSIFICACION,
  type NivelDiversificacion,
  nivelesDiversificacion,
  type Segmento,
  segmentosFamilia,
} from '../../../logica/estrategia/diversificacion';
import type { FilaContrato } from '../../../logica/estrategia/parte-cliente';
import { AYUDA_TIR_CONTRATO } from '../../../logica/estrategia/tir-contrato';
import { PERIODOS, type PeriodoFijo } from '../../../logica/portafolios/calculos';
import { AYER_ESTRATEGIA, INICIO_HISTORIA } from '../../../data/calendario';
import type { PeriodoId } from '../../../interfaces/contigo';
import { fmtFecha } from '../../../logica/portafolios/formato';
import { fmtP0 } from '../../../logica/portafolios/analisis-ficha';
import { fmtPesosCorto } from '../../../logica/portafolios/formato';
import { DatosEstrategia } from '../../../state/datos-estrategia';

/** La TIR de la ficha y su ayuda; sin dato, la ayuda de la de Contigo */
/** Periodo de la rentabilidad EA de las fichas: los del Monitor o un rango de fechas */
export type PeriodoFicha = PeriodoFijo | 'personalizado';

/** «en los últimos 3 meses», «en el año corrido», «desde el inicio» o «del 1 ene. 2025 al 15 nov. 2026» */
const FRASE_PERIODO: Record<PeriodoFijo, string> = {
  '3m': 'en los últimos 3 meses',
  '6m': 'en los últimos 6 meses',
  ytd: 'en el año corrido',
  '12m': 'en los últimos 12 meses',
  '24m': 'en los últimos 24 meses',
  inicio: 'desde el inicio',
};

const tirDe = (t: { tir: number | null; fuente: 'contigo' | 'calculada' | null } | undefined, frase: string) => ({
  tir: t?.tir ?? null,
  ayudaTir: AYUDA_TIR_CONTRATO[t?.fuente ?? 'contigo'].replace('TIR de los últimos 12 meses del contrato', `TIR del contrato ${frase}`),
});

/** Una ficha lista para pintar */
interface Ficha {
  numero: string;
  nombre: string | null;
  programa: { nombre: string; ayuda: string } | null;
  detalle: string | null;
  seleccionable: boolean;
  elegido: boolean;
  motivo: string | null;
  saldo: string;
  pct: string | null;
  segmentos: Segmento[];
  portafolios: number;
  clases: number;
  mayor: Segmento | null;
  /** TIR de los últimos 12 meses (% EA, con la regla de Monitor); null si no se puede saber */
  tir: number | null;
  /** De dónde sale la TIR: la de Contigo o la calculada con los flujos del contrato */
  ayudaTir: string;
  /** Más o menos diversificado; mejor o menor desempeño en 12 meses */
  etiquetas: { texto: string; nivel: NivelDiversificacion; ayuda: string }[];
}

/**
 * Las fichas de contrato de la etapa Opciones, homologadas con las del acompañamiento en el retiro (etapa Opciones):
 * Nombre | número, saldo con tags, barra de distribución plegable, tres cifras, fuente y «Seleccionar». Se elige un solo
 * contrato. Las etiquetas «Más diversificado» y «Menos diversificado» comparan cómo se reparte el saldo de cada
 * contrato entre clases de activo. Las obligatorias y las cesantías se ven en gris, sin elegirse.
 */
@Component({
  selector: 'nc-es-fichas-contrato',
  imports: [Icono, DecimalPipe],
  templateUrl: './fichas-contrato.html',
  styleUrl: './fichas-contrato.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:resize)': 'medir()' },
})
export class FichasContrato {
  private readonly datos = inject(DatosEstrategia);

  readonly filas = input.required<readonly FilaContrato[]>();
  readonly elegido = input.required<string | null>();
  readonly soloLectura = input(false);
  /** El contrato elegido */
  readonly elegir = output<string>();

  /** La distribución se abre en todas las fichas a la vez, para comparar */
  protected readonly verDist = signal(false);
  /** Rentabilidad EA y su selector de periodo: ocultos por decisión de UX (16-dic-2026); para mostrarlos, true */
  protected readonly conRentabilidad = false;

  // Periodo de la rentabilidad EA (por defecto 12 meses); «Personalizado» abre las fechas desde y hasta
  protected readonly periodos = [...PERIODOS, { id: 'personalizado', etiqueta: 'Elegir fechas', corta: 'Personalizado' }] as const;
  protected readonly periodo = signal<PeriodoFicha>('12m');
  protected readonly minFecha = INICIO_HISTORIA;
  protected readonly maxFecha = AYER_ESTRATEGIA;
  protected readonly desde = signal(`${Number(AYER_ESTRATEGIA.slice(0, 4)) - 1}${AYER_ESTRATEGIA.slice(4)}`);
  protected readonly hasta = signal(AYER_ESTRATEGIA);
  /** El rango solo vale si «desde» es anterior a «hasta»; si no, se sigue con 12 meses */
  protected readonly rangoInvalido = computed(() => this.periodo() === 'personalizado' && !(this.desde() < this.hasta()));
  private readonly periodoId = computed<PeriodoId>(() => {
    const p = this.periodo();
    if (p !== 'personalizado') return p;
    return this.rangoInvalido() ? '12m' : `rango:${this.desde()}:${this.hasta()}`;
  });
  protected readonly frasePeriodo = computed(() => {
    const p = this.periodo();
    if (p !== 'personalizado') return FRASE_PERIODO[p];
    return this.rangoInvalido() ? FRASE_PERIODO['12m'] : `del ${fmtFecha(this.desde())} al ${fmtFecha(this.hasta())}`;
  });

  protected elegirPeriodo(id: PeriodoFicha): void {
    this.periodo.set(id);
  }

  protected fijarFecha(cual: 'desde' | 'hasta', valor: string): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return;
    (cual === 'desde' ? this.desde : this.hasta).set(valor);
  }
  /** Segmento señalado en la barra (número de contrato + clase): se resalta en la leyenda */
  protected readonly activa = signal<string | null>(null);

  private readonly pista = viewChild<ElementRef<HTMLElement>>('pista');
  protected readonly puedeIzq = signal(false);
  protected readonly puedeDer = signal(false);
  protected readonly posicion = signal('');

  private readonly total = computed(() => this.filas().reduce((t, f) => t + (f.saldo ?? 0), 0));

  protected readonly fichas = computed<Ficha[]>(() => {
    const total = this.total();
    const div = nivelesDiversificacion(this.datos.diversificacion());
    const tirs = this.datos.desempenoContratos(this.periodoId());
    const frase = this.frasePeriodo();
    const etiquetas = (n: string): Ficha['etiquetas'] => {
      const r: Ficha['etiquetas'] = [];
      const d = div.get(n);
      if (d) r.push({ texto: ETIQUETA_DIVERSIFICACION[d], nivel: d, ayuda: AYUDA_DIVERSIFICACION });
      // «Mejor / Menor desempeño» se quitó: la rentabilidad va como cifra con su flecha
      return r;
    };
    return [...this.filas()]
      .sort(
        (a, b) =>
          Number(b.seleccionable) - Number(a.seleccionable) || (b.saldo ?? 0) - (a.saldo ?? 0),
      )
      .map((f) => {
        const d = f.seleccionable ? this.datos.diagnostico([f.numero]) : null;
        const segmentos = d ? segmentosFamilia(d.clase, true) : [];
        const mayor =
          [...segmentos].filter((s) => s.etiqueta !== 'Sin dato' && s.pct > 0).sort((a, b) => b.pct - a.pct)[0] ??
          null;
        return {
          numero: f.numero,
          nombre: f.nombre?.trim() || null,
          programa: f.programa ?? null,
          detalle: f.detalle ?? null,
          seleccionable: f.seleccionable,
          elegido: f.seleccionable && this.elegido() === f.numero,
          motivo: !f.seleccionable && f.motivo ? f.motivo : null,
          saldo: f.saldo !== null ? fmtPesosCorto(f.saldo) : '—',
          pct: total > 0 && f.saldo ? fmtP0((f.saldo / total) * 100) : null,
          segmentos,
          portafolios: d
            ? new Set(d.pos.posiciones.filter((p) => p.saldo > 0).map((p) => p.portafolio.toUpperCase())).size
            : 0,
          clases: d ? clasesConPeso(d.clase) : 0,
          mayor,
          etiquetas: etiquetas(f.numero),
          ...tirDe(tirs.find((t) => t.numero === f.numero), frase),
        };
      });
  });

  constructor() {
    afterNextRender(() => this.medir());
  }

  protected marcar(numero: string): void {
    if (!this.soloLectura()) this.elegir.emit(numero);
  }

  /** Tap o clic en la barra: abre la distribución sin marcar la ficha */
  protected abrirDist(e: Event): void {
    e.preventDefault();
    this.verDist.set(true);
  }

  protected alternarDist(e: Event): void {
    e.preventDefault();
    this.verDist.update((v) => !v);
  }

  /** Flechas y contador del carrusel: solo si hay más fichas de las que caben */
  protected medir(): void {
    const el = this.pista()?.nativeElement;
    if (!el) return;
    const fichas = [...el.children] as HTMLElement[];
    const n = fichas.length;
    this.puedeIzq.set(el.scrollLeft > 4);
    this.puedeDer.set(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    if (!n) return this.posicion.set('');
    const izq = el.getBoundingClientRect().left;
    const der = izq + el.clientWidth;
    const visibles = fichas
      .map((f, i) => ({ i, r: f.getBoundingClientRect() }))
      .filter(({ r }) => r.left >= izq - 4 && r.right <= der + 4)
      .map((x) => x.i + 1);
    const a = visibles[0] ?? 1;
    const b = visibles.at(-1) ?? a;
    this.posicion.set(a === b ? `${a} de ${n}` : `${a}–${b} de ${n}`);
  }

  protected mover(dir: 1 | -1): void {
    const el = this.pista()?.nativeElement;
    const ficha = el?.firstElementChild as HTMLElement | null;
    if (!el || !ficha) return;
    el.scrollBy({ left: dir * (ficha.offsetWidth + 16), behavior: 'smooth' });
  }

  protected readonly hayMas = computed(() => this.puedeIzq() || this.puedeDer());
}
