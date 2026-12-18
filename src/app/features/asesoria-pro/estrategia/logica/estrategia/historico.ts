// Cómo se habría comportado una distribución con los valores de unidad históricos de sus portafolios (1 de diciembre
// de 2026): una línea en base 100 con rebalanceo mensual a los mismos porcentajes. Es una simulación con datos pasados
// para la conversación: la rentabilidad pasada no garantiza rentabilidades futuras, no incluye costos de traslado,
// retenciones ni impuestos y no es una proyección. Arranca cuando todos los portafolios tienen datos (lo dice) y nunca
// rellena un valor que no llegó: un día sin dato de un portafolio usa su último valor conocido. Sin dependencias de la
// interfaz.
import {
  caidaMaxima,
  rendimientosAnuales,
  type CaidaMaxima,
  type RendimientoAnual,
} from '../portafolios/calculos';
import { volatilidadAnual } from '../portafolios/volatilidad';
import type { Pesos } from './propuesta';

export interface Punto {
  fecha: string;
  valor: number;
}

export interface Historico {
  puntos: Punto[];
  desde: string | null;
  hasta: string | null;
  /** Portafolios con peso sin ninguna serie: la línea no se arma */
  sinSerie: string[];
  /** El portafolio que más tarde empieza (la línea arranca en su primera fecha) */
  limitaInicio: string | null;
}

const VACIO: Historico = { puntos: [], desde: null, hasta: null, sinSerie: [], limitaInicio: null };

export function historicoRebalanceado(
  series: Readonly<Record<string, readonly Punto[]>>,
  pesos: Pesos,
): Historico {
  const ids = Object.entries(pesos)
    .filter(([, p]) => p > 0)
    .map(([id]) => id.toUpperCase());
  if (!ids.length) return VACIO;
  const porId = new Map<string, Punto[]>();
  const sinSerie: string[] = [];
  for (const id of ids) {
    const s = [...(series[id] ?? series[id.toLowerCase()] ?? [])]
      .filter((p) => Number.isFinite(p.valor) && p.valor > 0)
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (s.length) porId.set(id, s);
    else sinSerie.push(id);
  }
  if (sinSerie.length) return { ...VACIO, sinSerie };
  // Arranca cuando todos tienen dato y termina en el último día que todos tienen
  let inicio = '';
  let primero = '9999-12-31';
  let limitaInicio: string | null = null;
  let fin = '9999-12-31';
  for (const [id, s] of porId) {
    if (s[0]!.fecha > inicio) {
      inicio = s[0]!.fecha;
      limitaInicio = id;
    }
    if (s[0]!.fecha < primero) primero = s[0]!.fecha;
    if (s[s.length - 1]!.fecha < fin) fin = s[s.length - 1]!.fecha;
  }
  // Solo limita el inicio si empieza después que otro
  if (inicio === primero) limitaInicio = null;
  if (inicio > fin) return { ...VACIO, limitaInicio };
  const fechas = [...new Set([...porId.values()].flatMap((s) => s.map((p) => p.fecha)))]
    .filter((f) => f >= inicio && f <= fin)
    .sort();
  const total = ids.reduce((t, id) => t + (pesos[id] ?? pesos[id.toLowerCase()] ?? 0), 0);
  const w = new Map(ids.map((id) => [id, (pesos[id] ?? pesos[id.toLowerCase()] ?? 0) / total]));
  const ultimo = new Map<string, number>();
  const cursor = new Map(ids.map((id) => [id, 0]));
  const precio = (id: string, fecha: string) => {
    const s = porId.get(id)!;
    let i = cursor.get(id)!;
    while (i < s.length && s[i]!.fecha <= fecha) {
      ultimo.set(id, s[i]!.valor);
      i++;
    }
    cursor.set(id, i);
    return ultimo.get(id)!;
  };
  const puntos: Punto[] = [];
  let unidades = new Map<string, number>();
  let mes = '';
  let valor = 100;
  for (const fecha of fechas) {
    const precios = new Map(ids.map((id) => [id, precio(id, fecha)]));
    if (puntos.length) valor = ids.reduce((t, id) => t + unidades.get(id)! * precios.get(id)!, 0);
    // Rebalanceo al primer día con dato de cada mes (y al arrancar)
    if (fecha.slice(0, 7) !== mes) {
      mes = fecha.slice(0, 7);
      unidades = new Map(ids.map((id) => [id, (w.get(id)! * valor) / precios.get(id)!]));
    }
    puntos.push({ fecha, valor });
  }
  return {
    puntos,
    desde: puntos[0]?.fecha ?? null,
    hasta: puntos.at(-1)?.fecha ?? null,
    sinSerie: [],
    limitaInicio,
  };
}

export interface ResumenHistorico {
  /** Variación de punta a punta, en % */
  acumulada: number;
  /** La mayor caída desde un máximo anterior, en % (negativa o 0) */
  peorCaida: number;
}

export function resumenHistorico(puntos: readonly Punto[]): ResumenHistorico | null {
  if (puntos.length < 2) return null;
  let maximo = puntos[0]!.valor;
  let peor = 0;
  for (const p of puntos) {
    maximo = Math.max(maximo, p.valor);
    peor = Math.min(peor, (p.valor / maximo - 1) * 100);
  }
  return { acumulada: (puntos.at(-1)!.valor / puntos[0]!.valor - 1) * 100, peorCaida: peor };
}

/** Una distribución que se compara: su id en la comparación y sus porcentajes */
export interface LineaPesos {
  id: string;
  pesos: Pesos;
}

export interface HistoricosAlineados {
  /** El primer día en que todas las distribuciones tienen dato: todas arrancan ahí, comparables */
  inicio: string | null;
  /** Cada distribución desde `inicio`, en base 100 */
  porLinea: Record<string, Punto[]>;
  /** Portafolios con peso sin ninguna serie: no se arma ninguna línea */
  sinSerie: string[];
  /** El portafolio que hace arrancar tarde todas las líneas (solo si otro empieza antes) */
  limita: string | null;
}

/**
 * Las distribuciones que se comparan, simuladas con rebalanceo mensual y llevadas a un mismo inicio en base 100 (el día
 * más tardío en que arranca alguna), para que la gráfica, la volatilidad y las métricas hablen del mismo periodo.
 */
export function alinearHistoricos(
  series: Readonly<Record<string, readonly Punto[]>>,
  lineas: readonly LineaPesos[],
): HistoricosAlineados {
  const calculadas = lineas.map((l) => ({ id: l.id, h: historicoRebalanceado(series, l.pesos) }));
  const sinSerie = [...new Set(calculadas.flatMap((l) => l.h.sinSerie))];
  const inicio =
    calculadas
      .map((l) => l.h.desde)
      .filter((f): f is string => !!f)
      .sort()
      .at(-1) ?? null;
  const porLinea: Record<string, Punto[]> = {};
  if (inicio && !sinSerie.length)
    for (const l of calculadas) {
      const pts = l.h.puntos.filter((p) => p.fecha >= inicio);
      const base = pts[0]?.valor;
      if (base)
        porLinea[l.id] = pts.map((p) => ({ fecha: p.fecha, valor: (p.valor / base) * 100 }));
    }
  const ids = [...new Set(lineas.flatMap((l) => Object.keys(l.pesos).map((x) => x.toUpperCase())))];
  const primeras = ids
    .map((id) => ({ id, f: series[id]?.[0]?.fecha ?? null }))
    .filter((x): x is { id: string; f: string } => !!x.f);
  const masTemprana = primeras.map((x) => x.f).sort()[0];
  const limita =
    inicio && masTemprana && masTemprana < inicio
      ? (primeras.find((x) => x.f === inicio)?.id ??
        calculadas.find((l) => l.h.desde === inicio)?.h.limitaInicio ??
        null)
      : null;
  return { inicio, porLinea, sinSerie, limita };
}

/** Lo que se compara de cada distribución en el periodo de la gráfica */
export interface MetricasHistorico {
  desde: string;
  hasta: string;
  /** Variación de punta a punta (0,12 = 12 %) */
  acumulada: number;
  /** Llevada a un año (efectiva anual); null con menos de un año de datos, donde sería engañosa */
  anual: number | null;
  /** Volatilidad anual, con la misma fórmula del Monitor; null con menos de 10 rendimientos */
  volatilidad: number | null;
  /** La mayor caída y cuántos días tardó en recuperarse (la del Monitor) */
  caida: CaidaMaxima | null;
  /** Cada año calendario completo del periodo (el año en curso no cuenta) */
  anios: RendimientoAnual[];
  /** Con dos o más años completos; null si no hay con qué comparar */
  mejor: RendimientoAnual | null;
  peor: RendimientoAnual | null;
}

/** Días mínimos para llevar la variación a un año: con menos, la efectiva anual exagera */
const DIAS_MINIMOS_ANUAL = 360;
const DIA_MS = 24 * 60 * 60 * 1000;
const msDe = (f: string) => Date.parse(`${f}T00:00:00Z`);

export function metricasHistorico(puntos: readonly Punto[]): MetricasHistorico | null {
  const datos = puntos.filter((p) => Number.isFinite(p.valor) && p.valor > 0);
  const primero = datos[0];
  const ultimo = datos.at(-1);
  if (!primero || !ultimo || datos.length < 2) return null;
  const acumulada = ultimo.valor / primero.valor - 1;
  const dias = (msDe(ultimo.fecha) - msDe(primero.fecha)) / DIA_MS;
  const anios = rendimientosAnuales(datos);
  const ordenados = [...anios].sort((a, b) => a.cambio - b.cambio);
  return {
    desde: primero.fecha,
    hasta: ultimo.fecha,
    acumulada,
    anual: dias >= DIAS_MINIMOS_ANUAL ? (1 + acumulada) ** (365 / dias) - 1 : null,
    volatilidad: volatilidadAnual(datos),
    caida: caidaMaxima(datos),
    anios,
    mejor: anios.length >= 2 ? (ordenados.at(-1) ?? null) : null,
    peor: anios.length >= 2 ? (ordenados[0] ?? null) : null,
  };
}

/** Días que el dato de hace un año puede estar antes de la fecha exacta (fines de semana y festivos) */
const HOLGURA_MOVIL_DIAS = 7;

/**
 * Rentabilidad móvil: en cada día, lo que cambió el valor en los `dias` anteriores (0,08 = 8 %). Empieza cuando la
 * serie ya tiene esa historia; un día sin el dato de hace `dias` (con una semana de holgura) no tiene valor.
 */
export function rentabilidadMovil(puntos: readonly Punto[], dias = 365): Punto[] {
  const datos = puntos.filter((p) => Number.isFinite(p.valor) && p.valor > 0);
  const salida: Punto[] = [];
  let j = 0;
  for (const p of datos) {
    const objetivo = msDe(p.fecha) - dias * DIA_MS;
    while (j + 1 < datos.length && msDe(datos[j + 1]!.fecha) <= objetivo) j++;
    const base = datos[j]!;
    const t = msDe(base.fecha);
    if (t <= objetivo && objetivo - t <= HOLGURA_MOVIL_DIAS * DIA_MS)
      salida.push({ fecha: p.fecha, valor: p.valor / base.valor - 1 });
  }
  return salida;
}

export const VENTANAS_HISTORICO = [
  { id: '1a', etiqueta: '1 año', anios: 1 },
  { id: '3a', etiqueta: '3 años', anios: 3 },
  { id: '5a', etiqueta: '5 años', anios: 5 },
] as const;
export type VentanaHistorico = (typeof VENTANAS_HISTORICO)[number]['id'];

/** Las fechas de una ventana que termina hoy (yyyy-mm-dd) */
export function fechasVentana(
  ventana: VentanaHistorico,
  hoy: string,
): { desde: string; hasta: string } {
  const anios = VENTANAS_HISTORICO.find((v) => v.id === ventana)?.anios ?? 1;
  const [a, m, d] = hoy.slice(0, 10).split('-').map(Number) as [number, number, number];
  const desde = new Date(Date.UTC(a - anios, m - 1, d)).toISOString().slice(0, 10);
  return { desde, hasta: hoy.slice(0, 10) };
}
