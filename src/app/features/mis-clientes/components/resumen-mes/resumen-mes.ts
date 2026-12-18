import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal, WritableSignal } from '@angular/core';
import { CLIENTES_SEGMENTO, TOTAL_CLIENTES } from '@features/mis-clientes/data/mis-clientes.mock';
import {
  ANIO_ACTUAL,
  AUM_SEGMENTO,
  MES_HOY,
  MESES_CORTOS,
  MESES_LARGOS,
  NUEVOS_MES,
  TOP_CLIENTES,
} from '@features/mis-clientes/data/resumen.mock';
import { aumMensual, cifraCorta, clientesMensual, pctTexto, valorComparado, variacionPct } from '@features/mis-clientes/utils/resumen';

type Contra = 'anterior' | 'anio';
type MedidaSegmento = 'clientes' | 'saldo';

/** Geometría de la línea anual (SVG). */
const ANCHO = 560;
const ALTO = 170;
const IZQ = 78;
const DER = 12;
const ARR = 26;
const ABA = 16;

const miles = (n: number) => Math.round(n).toLocaleString('es-CO').replace(/,/g, '.');
/** «$ 1.150 mM» para el eje y la línea (igual que la proyección). */
const mm = (v: number) => '$ ' + miles(v / 1e9) + ' mM';

/**
 * «Mis clientes» · Resumen del mes (diseño «resumen asesores»): clientes en la cartera y clientes nuevos con su
 * variación y «Comparar», dona de segmentos (clientes o saldo), saldo administrado del año y Top 10 por saldo.
 */
@Component({
  selector: 'nc-resumen-mes',
  imports: [NgTemplateOutlet],
  templateUrl: './resumen-mes.html',
  styleUrl: './resumen-mes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumenMes {
  /** Mes elegido en «Así se mueve tu cartera en …» (0 = enero de 2026). */
  readonly mes = input.required<number>();

  protected readonly miles = miles;
  protected readonly cifra = cifraCorta;
  protected readonly mm = mm;
  protected readonly meses = MESES_CORTOS;
  protected readonly anio = ANIO_ACTUAL;
  protected readonly mesHoy = MES_HOY;

  private readonly aum = aumMensual();
  private readonly clientes = clientesMensual();
  private readonly nuevos = { 2025: [...NUEVOS_MES[2025]], 2026: [...NUEVOS_MES[2026]] };

  protected readonly nombreMes = computed(() => MESES_LARGOS[this.mes()].toLowerCase());
  protected readonly parcial = computed(() => this.mes() === MES_HOY);

  // ── Indicadores con «Comparar» ──
  protected readonly contraClientes = signal<Contra>('anterior');
  protected readonly contraNuevos = signal<Contra>('anterior');

  protected readonly kpiClientes = computed(() => this.kpi(this.clientes, this.contraClientes()));
  protected readonly kpiNuevos = computed(() => this.kpi(this.nuevos, this.contraNuevos()));

  /** Texto de la opción de comparación, p. ej. «noviembre 2026» o «diciembre 2025». */
  protected etiquetaContra(c: Contra): string {
    const m = this.mes();
    if (c === 'anio') return `${MESES_LARGOS[m].toLowerCase()} ${ANIO_ACTUAL - 1}`;
    return m === 0 ? `diciembre ${ANIO_ACTUAL - 1}` : `${MESES_LARGOS[m - 1].toLowerCase()} ${ANIO_ACTUAL}`;
  }

  private kpi(serie: Readonly<Record<2025 | 2026, readonly number[]>>, contra: Contra) {
    const actual = serie[2026][this.mes()];
    const base = valorComparado(serie, this.mes(), contra);
    const v = variacionPct(actual, base);
    return { valor: miles(actual), variacion: pctTexto(v), sube: v > 0, baja: v < 0, contra: this.etiquetaContra(contra) };
  }

  protected elegirContra(sig: WritableSignal<Contra>, valor: string): void {
    sig.set(valor === 'anio' ? 'anio' : 'anterior');
  }

  // ── Dona de segmentos (como en Radiografía), por clientes o por saldo ──
  protected readonly medida = signal<MedidaSegmento>('clientes');
  protected readonly segmentos = computed(() => {
    const porSaldo = this.medida() === 'saldo';
    const datos = CLIENTES_SEGMENTO.map((s) => ({
      nombre: s.segmento,
      valor: porSaldo ? AUM_SEGMENTO.find((a) => a.segmento === s.segmento)!.saldo : s.clientes,
    }));
    const total = datos.reduce((a, b) => a + b.valor, 0);
    const C = 2 * Math.PI * 70;
    let off = 0;
    return datos.map((d) => {
      const L = (d.valor / total) * C;
      const largo = Math.max(L - 2, 0.5);
      const pct = Math.round((d.valor / total) * 100);
      const vm = {
        nombre: d.nombre,
        texto: porSaldo ? cifraCorta(d.valor) : miles(d.valor),
        pct: d.valor > 0 && pct === 0 ? '<1' : String(pct),
        dash: `${largo.toFixed(2)} ${(C - largo).toFixed(2)}`,
        offset: (-off).toFixed(2),
      };
      off += L;
      return vm;
    });
  });
  protected readonly centro = computed(() =>
    this.medida() === 'saldo' ? { cifra: '$ 1,21', unidad: 'billones' } : { cifra: miles(TOTAL_CLIENTES), unidad: 'clientes' },
  );
  protected readonly segLabel = computed(
    () =>
      `Tu cartera por segmento, según ${this.medida() === 'saldo' ? 'el saldo administrado' : 'el número de clientes'}: ` +
      this.segmentos()
        .map((s) => `${s.nombre} ${s.texto} (${s.pct}%)`)
        .join(', ') +
      '.',
  );

  // ── Saldo administrado del año, con «Comparar con 2025» ──
  protected readonly comparaAnio = signal(false);
  protected readonly linea = computed(() => {
    const hasta = MES_HOY;
    const actual = this.aum[2026].slice(0, hasta + 1);
    const previo = this.aum[2025];
    const valores = this.comparaAnio() ? [...actual, ...previo] : actual;
    const min = Math.min(...valores);
    const max = Math.max(...valores);
    const pad = (max - min) * 0.12 || 1;
    const lo = min - pad;
    const hi = max + pad;
    const x = (i: number) => IZQ + (i * (ANCHO - IZQ - DER)) / 11;
    const y = (v: number) => ARR + ((hi - v) * (ALTO - ARR - ABA)) / (hi - lo);
    const path = (vs: readonly number[]) => vs.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
    const m = Math.min(this.mes(), hasta);
    const ticks = [hi - pad, (hi + lo) / 2, lo + pad].map((v) => ({ y: y(v), texto: mm(v) }));
    return {
      actual: path(actual),
      previo: path(previo),
      puntos: actual.map((v, i) => ({ x: x(i), y: y(v), mes: MESES_LARGOS[i], valor: mm(v) })),
      // El globo del mes elegido no se sale de la gráfica en enero ni en diciembre
      sel: { x: x(m), gx: Math.min(Math.max(x(m), IZQ + 44), ANCHO - 44), y: y(actual[m]), texto: mm(actual[m]) },
      ticks,
      ejeX: MESES_CORTOS.map((t, i) => ({ x: x(i), t })),
      ancho: ANCHO,
      alto: ALTO,
      base: ALTO - ABA,
      izq: IZQ,
      der: ANCHO - DER,
      valorMes: mm(actual[m]),
      valorPrevio: mm(previo[m]),
      variacion: pctTexto(variacionPct(actual[m], previo[m])),
    };
  });
  protected readonly filasAum = computed(() =>
    MESES_LARGOS.map((nombre, i) => ({
      nombre,
      actual: i <= MES_HOY ? mm(this.aum[2026][i]) : '—',
      previo: mm(this.aum[2025][i]),
    })),
  );

  // ── Top 10 por saldo, escalado al cierre del mes elegido ──
  protected readonly top = computed(() => {
    const factor = this.aum[2026][this.mes()] / this.aum[2026][MES_HOY];
    const max = TOP_CLIENTES[0].saldo * factor;
    return TOP_CLIENTES.map((c, i) => {
      const saldo = c.saldo * factor;
      return { puesto: i + 1, nombre: c.nombre, texto: cifraCorta(saldo), alto: (saldo / max) * 100 };
    });
  });
}
