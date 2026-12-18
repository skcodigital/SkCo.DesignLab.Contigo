// La gráfica comparativa de «Desempeño de los portafolios» (como la gráfica de portafolios del Monitor del cliente):
// una línea por portafolio con su valor de unidad en base 100 (100 = el primer día del periodo), para comparar de un
// vistazo cómo se movió cada uno. Lógica pura, sin I/O.
import type { FilaHistorica } from './grafica-historica';
import type { MovimientoPortafolio } from '../../interfaces/contigo';
import type { PuntoUnidad } from './desempeno';

export interface LineaDesempeno {
  id: string;
  nombre: string;
  color: string;
  /** Línea destacada (más gruesa), p. ej. la estrategia nueva */
  destacada?: boolean;
  /** Línea punteada, p. ej. la estrategia actual */
  punteada?: boolean;
}

/** Lo que la gráfica dibuja: una serie con su nombre; color y trazo son opcionales (si no, el del orden) */
export interface SerieGrafica {
  id: string;
  nombre: string;
  serie: readonly PuntoUnidad[];
  color?: string;
  destacada?: boolean;
  punteada?: boolean;
  /** Sus aportes y retiros del periodo: van como marcas sobre la línea */
  movimientos?: readonly MovimientoPortafolio[];
}

/** Colores de los portafolios en orden fijo (tema → paleta de gráficas de la librería); del séptimo en adelante, gris */
export const colorPortafolio = (i: number) =>
  i < 6 ? `var(--portafolio-${i + 1})` : 'var(--portafolio-solo)';

/** «FPV Acciones Global / FPV_GloAcciones» → «FPV Acciones Global» */
export const sinCodigo = (n: string) => n.split(' / ')[0] ?? n;

/**
 * Una fila por fecha con el valor de unidad de cada portafolio en base 100 (100 = su primer día del periodo). Un
 * portafolio sin dato en una fecha queda sin valor en esa fila.
 */
export function filasDesempeno(
  series: readonly { id: string; serie: readonly PuntoUnidad[] }[],
): FilaHistorica[] {
  const fechas = [...new Set(series.flatMap((s) => s.serie.map((p) => p.fecha)))].sort();
  const porId = series.map((s) => {
    const base = s.serie[0]?.valor ?? 0;
    return {
      id: s.id,
      valores: new Map(s.serie.map((p) => [p.fecha, base > 0 ? (p.valor / base) * 100 : NaN])),
    };
  });
  return fechas.map((fecha) => {
    const f: FilaHistorica = { fecha };
    for (const s of porId) {
      const v = s.valores.get(fecha);
      if (v !== undefined && Number.isFinite(v)) f[s.id] = v;
    }
    return f;
  });
}

const unDecimal = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const entero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });

/** Base 100 en el tooltip, con su variación: «104,2 (+4,2 %)» */
export const fmtVariacion = (v: number) => {
  const d = v - 100;
  return `${unDecimal.format(v)} (${d > 0 ? '+' : d < 0 ? '−' : ''}${unDecimal.format(Math.abs(d))} %)`;
};
/** Base 100 en el eje: «110» */
export const fmtEjeVariacion = (v: number) => entero.format(v);

export const TITULO_GRAFICA_DESEMPENO = 'Valor de la unidad en base 100';
export const AYUDA_LEYENDA_DESEMPENO = 'Toca un portafolio para mostrarlo u ocultarlo y comparar';
export const NOTA_GRAFICA_DESEMPENO =
  'Base 100: cada línea parte de 100 el primer día del periodo; 110 es una subida del 10 %. La rentabilidad pasada no garantiza rentabilidades futuras.';
