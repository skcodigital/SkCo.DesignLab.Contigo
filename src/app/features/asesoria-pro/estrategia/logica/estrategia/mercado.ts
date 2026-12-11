// Lógica del contexto de mercado del journey de estrategia (Mercado de Wealth Navigator, 1 de diciembre de 2026): los
// indicadores de la barra de mercados de Monitor agrupados por la exposición del cliente que los relaciona, cada uno con
// su valor, su fecha de corte y su variación a 1, 3, 6 y 12 meses en barras. Los mercados solo traen la variación por
// periodo: nunca se dibuja una línea que no llegó; si un indicador trae puntos diarios, se ve su línea del último año.
// Es una relación por exposición, no una causa: no explica movimientos ni anticipa nada. Nada es en tiempo real. Sin la
// plantilla.
import type { Comparable, SerieComparable } from '../../interfaces/contigo';
import type { Seccion } from '../../interfaces/seccion';
import { fmtFecha } from '../portafolios/formato';
import {
  codigoDeComparable,
  relacionesMercado,
  UMBRAL_RELACION,
  type ExposicionCliente,
  type RelacionMercado,
} from './relacion-mercado';

const num = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });
const pct1 = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
/** «+1,2 %», «−3,4 %» */
export const signoMercado = (v: number) =>
  `${v > 0 ? '+' : v < 0 ? '−' : ''}${pct1.format(Math.abs(v))} %`;

export const PERIODOS_MERCADO = [
  { dias: 30, etiqueta: '1 m' },
  { dias: 90, etiqueta: '3 m' },
  { dias: 180, etiqueta: '6 m' },
  { dias: 365, etiqueta: '12 m' },
] as const;

/** Las fechas de las series: el último año hasta `hoy` (yyyy-mm-dd) */
export function fechasMercado(hoy: string): { desde: string; hasta: string } {
  const d = new Date(`${hoy}T12:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  return { desde: d.toISOString().slice(0, 10), hasta: hoy };
}

/** Un grupo de indicadores por la exposición que los relaciona */
export interface GrupoMercado {
  razon: string;
  pct: number;
  indicadores: Comparable[];
}

export interface VistaMercado {
  relaciones: RelacionMercado[];
  /** Grupos por la exposición que los relaciona («El 28 % está en renta variable internacional» → S&P 500 y NASDAQ) */
  grupos: GrupoMercado[];
  /** Los indicadores que se ven (de ellos se piden las series) */
  visibles: Comparable[];
  /** La fecha más reciente de los indicadores */
  corte: string | null;
}

/** Los indicadores relacionados con la exposición (o todos, en la pestaña Mercado del panel) */
export function vistaMercado(
  datos: readonly Comparable[],
  exposicion: ExposicionCliente | null,
  completo: boolean,
): VistaMercado {
  const relaciones = exposicion ? relacionesMercado(exposicion) : [];
  const porCodigo = new Map<string, Comparable>();
  for (const c of datos) {
    const k = codigoDeComparable(c.id);
    if (k) porCodigo.set(k, c);
  }
  const g = new Map<string, GrupoMercado>();
  for (const r of relaciones) {
    const c = porCodigo.get(r.indicador);
    if (!c) continue;
    const x = g.get(r.razon) ?? { razon: r.razon, pct: r.pct, indicadores: [] };
    x.indicadores.push(c);
    g.set(r.razon, x);
  }
  const grupos = [...g.values()];
  return {
    relaciones,
    grupos,
    visibles: completo ? [...datos] : grupos.flatMap((x) => x.indicadores),
    corte:
      datos
        .map((c) => c.ultimo?.fecha)
        .filter((f): f is string => !!f)
        .sort()
        .at(-1) ?? null,
  };
}

/** El indicador se relaciona con la exposición del cliente (etiqueta «Su exposición» en la vista completa) */
export const esRelacionado = (relaciones: readonly RelacionMercado[], c: Pick<Comparable, 'id'>) =>
  relaciones.some((r) => r.indicador === codigoDeComparable(c.id));

export const CONSULTANDO_MERCADO = 'Consultando los indicadores de mercado…';

/** Por qué no se ven los indicadores (la consulta falló o no llegó) */
export const textoSinMercado = (mercados: Seccion<unknown> | null | undefined) =>
  mercados?.estado === 'error'
    ? `${mercados.mensaje} (${mercados.servicio ?? 'Monitor'}).`
    : 'Monitor no entregó los indicadores de mercado.';

export const textoSinRelacion = () =>
  `Ningún indicador se relaciona con su exposición (desde el ${UMBRAL_RELACION} % de una clase de activo o moneda).`;

export const ETIQUETA_RELACION = 'Relación por exposición, no causa';
export const NOTA_RELACION =
  'Los indicadores muestran el contexto; no explican por qué se movió un portafolio ni anticipan su comportamiento.';
export const FUENTE_MERCADO =
  'Monitor, barra de mercados y su variación por periodo; no es en tiempo real';
export const ETIQUETA_SU_EXPOSICION = 'Su exposición';

/** El anillo con el % de la exposición que relaciona el grupo */
export function medidorMercado(pct: number): {
  valor: number;
  aria: string;
  texto: string;
  dasharray: string;
} {
  const r = 15;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, pct));
  return {
    valor: v,
    aria: `${Math.round(v)} % de su saldo`,
    texto: `${Math.round(v)}%`,
    dasharray: `${(v / 100) * c} ${c}`,
  };
}

/** El valor del indicador: «4.123,45»; «—» sin dato */
export const valorIndicador = (c: Comparable) =>
  c.ultimo?.valor != null ? num.format(c.ultimo.valor) : '—';

/** «al 12 nov 2026»; null sin fecha */
export const fechaIndicador = (c: Comparable) =>
  c.ultimo?.fecha ? `al ${fmtFecha(c.ultimo.fecha.slice(0, 10))}` : null;

/** Una barra de variación: hacia arriba (sube) o hacia abajo (baja) desde cero */
export interface BarraMercado {
  etiqueta: string;
  /** En %; null sin dato */
  v: number | null;
  /** Alto de la barra en px (0 sin dato) */
  alto: number;
  texto: string;
}

/**
 * La variación por periodo de Monitor (fracción); sin ella, la mensual y la anual de la barra de mercados (en %). Con
 * la etiqueta para lectores de pantalla
 */
export function barrasMercado(
  c: Comparable,
  serie: SerieComparable | null,
): { barras: BarraMercado[]; aria: string } {
  const periodos = PERIODOS_MERCADO.map((p) => {
    const x = serie?.periodos?.find((s) => s.dias === p.dias);
    const v =
      x != null
        ? x.cambio * 100
        : p.dias === 30
          ? c.ultimo?.variacionMensual
          : p.dias === 365
            ? c.ultimo?.variacionAnual
            : null;
    return { etiqueta: p.etiqueta, v: v ?? null };
  });
  const max = Math.max(1, ...periodos.map((p) => Math.abs(p.v ?? 0)));
  return {
    barras: periodos.map((p) => ({
      ...p,
      alto: p.v === null ? 0 : Math.max(2, (Math.abs(p.v) / max) * 22),
      texto: p.v === null ? '—' : signoMercado(p.v),
    })),
    aria: periodos
      .map((p) => `${p.etiqueta}: ${p.v === null ? 'sin dato' : signoMercado(p.v)}`)
      .join(', '),
  };
}

/** La línea del último año (solo si el indicador trae puntos diarios): los puntos del polyline en 100 × 30 */
export function lineaMercado(puntos: readonly { fecha: string; valor: number }[]): string | null {
  if (puntos.length <= 1) return null;
  const vs = puntos.map((p) => p.valor);
  const min = Math.min(...vs);
  const max = Math.max(...vs);
  const rango = max - min || 1;
  return puntos
    .map((p, i) => `${(i / (puntos.length - 1)) * 100},${30 - ((p.valor - min) / rango) * 28 - 1}`)
    .join(' ');
}
