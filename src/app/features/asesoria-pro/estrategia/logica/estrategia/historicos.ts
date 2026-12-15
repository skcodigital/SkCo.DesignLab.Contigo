// Las distribuciones que se comparan en Alternativas, simuladas con los valores de unidad de sus portafolios en la
// ventana elegida: una sola consulta para la gráfica, la volatilidad con la alerta por perfil y las métricas, que así
// hablan siempre del mismo periodo. Es la parte de cálculo de useHistoricos de Wealth Navigator como función pura: los
// cálculos están en historico.ts.
import type { Seccion } from '../../interfaces/seccion';
import {
  alinearHistoricos,
  fechasVentana,
  metricasHistorico,
  type HistoricosAlineados,
  type LineaPesos,
  type MetricasHistorico,
  type Punto,
  type VentanaHistorico,
} from './historico';

export interface DatosHistoricos {
  estado: 'error' | 'ok';
  /** Si la consulta falló: el mensaje y el servicio */
  error: { mensaje: string; servicio: string } | null;
  alineados: HistoricosAlineados | null;
  /** Por id de línea; null si la línea no se pudo armar */
  metricas: Record<string, MetricasHistorico | null>;
  desde: string;
  hasta: string;
}

/** Los portafolios cuyos valores de unidad se piden (id en mayúsculas) */
export const idsHistoricos = (lineas: readonly LineaPesos[]) => [
  ...new Set(lineas.flatMap((l) => Object.keys(l.pesos).map((x) => x.toUpperCase()))),
];

/** Las fechas de la consulta de valores de unidad de una ventana, contadas desde `hoy` (yyyy-mm-dd) */
export const fechasHistoricos = (ventana: VentanaHistorico, hoy: string) =>
  fechasVentana(ventana, hoy);

/**
 * Las líneas simuladas (useHistoricos). `series`: los valores de unidad de idsHistoricos entre fechasHistoricos
 * (seriesFondosDe); null o undefined si todavía no llegan. `hoy`: la fecha de hoy (yyyy-mm-dd).
 */
export function historicosDe(
  lineas: readonly LineaPesos[],
  ventana: VentanaHistorico,
  series: Seccion<Readonly<Record<string, readonly Punto[]>>> | null | undefined,
  hoy: string,
): DatosHistoricos {
  const { desde, hasta } = fechasVentana(ventana, hoy);
  return historicosEntre(lineas, desde, hasta, series);
}

/** Las líneas simuladas entre dos fechas cualesquiera (yyyy-mm-dd), con los valores de unidad de ese rango */
export function historicosEntre(
  lineas: readonly LineaPesos[],
  desde: string,
  hasta: string,
  series: Seccion<Readonly<Record<string, readonly Punto[]>>> | null | undefined,
): DatosHistoricos {
  const ids = idsHistoricos(lineas);
  const s = ids.length > 0 ? series : null;
  const datos = s?.estado === 'ok' ? s.datos : null;
  const alineados =
    datos || s?.estado === 'sin-datos' ? alinearHistoricos(datos ?? {}, lineas) : null;
  return {
    estado: s?.estado === 'error' ? 'error' : 'ok',
    error: s?.estado === 'error' ? { mensaje: s.mensaje, servicio: s.servicio ?? 'Contigo' } : null,
    alineados,
    metricas: Object.fromEntries(
      lineas.map((l) => [l.id, metricasHistorico(alineados?.porLinea[l.id] ?? [])]),
    ),
    desde,
    hasta,
  };
}
