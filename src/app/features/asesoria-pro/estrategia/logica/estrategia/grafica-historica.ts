// Lógica de la gráfica histórica de las distribuciones que se comparan (GraficaHistorica de Wealth Navigator, 1 de
// diciembre de 2026; lote 3 de la validación con asesores): cómo se habría comportado cada una con los valores de unidad
// de sus portafolios, en base 100 y con rebalanceo mensual a los mismos porcentajes, o su rentabilidad móvil a 12 meses
// (lo que cambió en el año anterior a cada día). Lee la misma simulación que la volatilidad y las métricas
// (historicos.ts). Sirve para conversar sobre el comportamiento pasado; no es una proyección ni una recomendación, y la
// rentabilidad pasada no garantiza rentabilidades futuras. Sin la plantilla.
import { fmtFecha, fmtPct, fmtPctEntero } from '../portafolios/formato';
import type { LineaComparada } from './comparacion';
import { rentabilidadMovil, type HistoricosAlineados, type Punto } from './historico';
import type { DatosHistoricos } from './historicos';

const pct1 = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const entero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
/** «+12,3 %», «−4,0 %», «0,0 %» */
const signo = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${pct1.format(Math.abs(v))} %`;

/** Las marcas del eje de fechas: «nov. 26» */
export const fmtMesEjeHistorico = (f: string) =>
  new Date(`${f}T12:00:00`).toLocaleDateString('es-CO', { month: 'short', year: '2-digit' });

export type VistaHistorica = 'valor' | 'movil';

export const VISTAS_HISTORICA: readonly { id: VistaHistorica; etiqueta: string }[] = [
  { id: 'valor', etiqueta: 'Valor en base 100' },
  { id: 'movil', etiqueta: 'Rentabilidad a 12 meses' },
];

/** Una fila de la gráfica: la fecha y el valor de cada línea */
export type FilaHistorica = Record<string, number | string>;

/** Una fila por fecha con el valor de cada línea */
export function filasHistoricas(
  porLinea: Readonly<Record<string, readonly Punto[]>>,
): FilaHistorica[] {
  const por = new Map<string, FilaHistorica>();
  for (const [id, pts] of Object.entries(porLinea))
    for (const p of pts) {
      const fila = por.get(p.fecha) ?? { fecha: p.fecha };
      fila[id] = p.valor;
      por.set(p.fecha, fila);
    }
  return [...por.values()].sort((a, b) => String(a['fecha']).localeCompare(String(b['fecha'])));
}

/** Las filas de las dos vistas: en base 100 y la rentabilidad móvil a 12 meses */
export function datosHistoricos(a: HistoricosAlineados | null): {
  valor: FilaHistorica[];
  movil: FilaHistorica[];
} {
  if (!a) return { valor: [], movil: [] };
  return {
    valor: filasHistoricas(a.porLinea),
    movil: filasHistoricas(
      Object.fromEntries(
        Object.entries(a.porLinea).map(([id, pts]) => [id, rentabilidadMovil(pts)]),
      ),
    ),
  };
}

/** El valor de una línea en el tooltip: «+12,3 %» sobre 100 en la base 100; la rentabilidad en la móvil */
export const formatoHistorico = (vista: VistaHistorica, v: number) =>
  vista === 'valor' ? signo(v - 100) : fmtPct(v);

/** Las marcas del eje vertical */
export const formatoEjeHistorico = (vista: VistaHistorica, v: number) =>
  vista === 'valor' ? entero.format(v) : fmtPctEntero(v);
export const anchoEjeHistorico = (vista: VistaHistorica) => (vista === 'valor' ? 36 : 44);

export const TITULO_HISTORICA = 'Cómo se habría comportado';
export const ARIA_VISTA_HISTORICA = 'Qué muestra la gráfica';
export const ARIA_LINEAS = 'Líneas';
export const CONSULTANDO_HISTORICO = 'Consultando el valor de unidad de los portafolios…';
export const TOOLTIP_MOVIL = 'Lo que cambió en los 12 meses anteriores';

/** Qué mostrar en vez de la gráfica; null si se puede dibujar (no cubre la consulta en curso) */
export function avisoHistorico(
  h: Pick<DatosHistoricos, 'error' | 'alineados'>,
  filas: number,
  nombres: (id: string) => string,
): { titulo: string; texto: string } | { titulo: null; texto: string } | null {
  if (h.error)
    return {
      titulo: 'Sin el valor de unidad histórico',
      texto: `${h.error.mensaje} (${h.error.servicio}).`,
    };
  const a = h.alineados;
  if (a?.sinSerie.length)
    return {
      titulo: 'No se puede armar la gráfica',
      texto: `Contigo no devolvió el valor de unidad de ${a.sinSerie.map(nombres).join(', ')} en este periodo.`,
    };
  if (filas < 2)
    return {
      titulo: null,
      texto: 'No hay días con datos de todos los portafolios en este periodo.',
    };
  return null;
}

export const SIN_MOVIL =
  'Para la rentabilidad a 12 meses hace falta más de un año de historia: elige 3 o 5 años.';

/** La nota bajo la gráfica: desde cuándo, qué portafolio limita el inicio y la advertencia */
export function notaHistorica(
  a: Pick<HistoricosAlineados, 'inicio' | 'limita'>,
  vista: VistaHistorica,
  nombres: (id: string) => string,
): string {
  return `Simulación con los valores de unidad históricos de cada portafolio, con rebalanceo mensual a los mismos porcentajes, desde el ${a.inicio ? fmtFecha(a.inicio) : '—'}${a.limita ? ` (${nombres(a.limita)} no tiene datos antes)` : ''}.${
    vista === 'movil'
      ? ' Cada punto es lo que cambió la distribución en los 12 meses anteriores a ese día.'
      : ''
  } La rentabilidad pasada no garantiza rentabilidades futuras; no incluye costos de traslado, retenciones ni impuestos. No es una proyección ni una recomendación.`;
}

/** El trazo de una línea en la leyenda y en la gráfica */
export const trazoLeyenda = (l: Pick<LineaComparada, 'punteada'>) =>
  l.punteada ? '5 3' : undefined;
export const trazoLinea = (l: Pick<LineaComparada, 'punteada'>) => (l.punteada ? '5 4' : undefined);

export const FUENTE_HISTORICA = 'Contigo, valor de unidad de cada portafolio';
export const PREFIJO_FUENTE_HISTORICA = 'hasta el';
