/**
 * Lógica de la tabla «Cómo le fue en cada ventana» de Monitor (TablaComparativa de TablaVentanas en Wealth Navigator),
 * que usa el detalle de un portafolio en el journey: qué dice cada celda, los títulos con la explicación completa, las
 * notas de abajo y la vista por año. Sin la plantilla: el tono de cada cifra va como «negativo», «positivo» o «neutro»
 * (en Wealth Navigator, text-destructive, text-primary y text-foreground).
 */
import {
  VENTANA_PERIODO,
  VENTANAS,
  type CaidaMaxima,
  type DefVentana,
  type EstadisticaVentana,
  type RendimientoAnual,
} from './calculos';
import { fmtFecha, fmtPctEntero, fmtPctSigno } from './formato';

export const SIN_VENTANA =
  'El periodo elegido no alcanza esta ventana o Contigo no la entrega; amplía el periodo para verla';

/** Las ventanas como las lee el asesor: hacia atrás desde el último dato */
export const largoDe = (id: DefVentana['id']) =>
  [...VENTANAS, VENTANA_PERIODO].find((v) => v.id === id)?.largo;

export type TonoCifra = 'negativo' | 'positivo' | 'neutro';

export const tono = (v: number): TonoCifra => (v < 0 ? 'negativo' : v > 0 ? 'positivo' : 'neutro');

/** Qué dato se lee en la tabla: uno a la vez, para que cada celda diga una sola cosa */
export type MetricaVentana = 'variacion' | 'anual' | 'alza' | 'caida' | 'anios';

export const METRICAS_VENTANA: {
  id: MetricaVentana;
  etiqueta: string;
  ayuda: (que: string) => string;
}[] = [
  {
    id: 'variacion',
    etiqueta: 'Variación',
    ayuda: (que) =>
      `Cuánto subió o bajó ${que} en cada ventana, contada hacia atrás desde el último dato.`,
  },
  {
    id: 'anual',
    etiqueta: 'Equivale al año',
    ayuda: () =>
      'La misma variación llevada a tasa efectiva anual (EA), para comparar ventanas de distinta duración. En 30 días un movimiento pequeño se ve grande: léela junto con la variación.',
  },
  {
    id: 'alza',
    etiqueta: 'Días al alza',
    ayuda: (que) =>
      `De los días con dato, en cuántos ${que} subió frente al día anterior. Más alto indica una subida más constante; cerca de 50 % es un camino con altibajos.`,
  },
  {
    id: 'caida',
    etiqueta: 'Máxima caída',
    ayuda: (que) =>
      `La mayor caída de ${que} en cada ventana, de su punto más alto al más bajo que vino después, y cuántos días tardó en volver a ese punto alto. Calculada con los valores de unidad de Contigo.`,
  },
  {
    id: 'anios',
    etiqueta: 'Por año',
    ayuda: (que) =>
      `Cuánto subió o bajó ${que} en cada año calendario completo del periodo elegido (de cierre a cierre de diciembre), con el mejor y el peor año marcados. Calculado con los valores de unidad de Contigo.`,
  },
];

/** La caída completa, para el título de la celda */
export function resumenCaida(c: CaidaMaxima): string {
  if (c.caida >= 0) return 'No tuvo caídas en esta ventana.';
  const vuelta =
    c.recuperacion === null
      ? 'Al último dato todavía no vuelve a ese punto alto.'
      : `Volvió al punto alto el ${fmtFecha(c.recuperacion)}, ${c.diasRecuperacion} días después del punto más bajo.`;
  return `Cayó ${fmtPctSigno(c.caida)} del ${fmtFecha(c.pico.fecha)} (punto alto) al ${fmtFecha(c.piso.fecha)} (punto más bajo), en ${c.diasCaida} días. ${vuelta}`;
}

/** Texto de una ventana completa, para el título de la celda */
export function resumenVentana(s: EstadisticaVentana): string {
  const largo = largoDe(s.id) ?? s.etiqueta;
  const alza =
    s.positivos === null
      ? ''
      : ` Subió ${s.positivos} de ${s.conDato} días (${fmtPctEntero(s.pctPositivos)}).`;
  return `${largo}: ${fmtPctSigno(s.cambio)}, equivale a ${fmtPctSigno(s.ea)} EA.${alza}`;
}

export interface FilaTabla {
  id: string;
  nombre: string;
  color: string;
  stats: (EstadisticaVentana | null)[];
  /** Fila de comparación: va con un rótulo y más tenue que las del cliente */
  comparacion?: boolean;
  /** Años calendario completos de la serie (rendimientosAnuales); null o ausente si no tiene serie diaria */
  anios?: readonly RendimientoAnual[] | null;
}

export const NO_APLICA_ALZA =
  'No aplica: las tasas se acumulan y siempre suben, y los mercados no traen la serie diaria';
export const NO_APLICA_CAIDA =
  'No aplica: las tasas se acumulan y no caen, y los mercados no traen la serie diaria';

/** Lo que muestra una celda de la tabla de ventanas en la métrica elegida */
export type CeldaVentana =
  /** «—» con su explicación */
  | { tipo: 'vacia'; titulo: string }
  /** Días al alza: el porcentaje, una barrita y «27 de 30» */
  | {
      tipo: 'alza';
      texto: string;
      /** Ancho de la barrita, en % */
      ancho: number;
      /** «positivo» desde el 50 %; si no, «aviso» */
      tonoBarra: 'positivo' | 'aviso';
      detalle: string;
      titulo: string;
    }
  /** Máxima caída: la caída y cuánto tardó en recuperarse */
  | { tipo: 'caida'; texto: string; tono: TonoCifra; detalle: string | null; titulo: string }
  /** Variación o su equivalente anual */
  | { tipo: 'cifra'; texto: string; tono: TonoCifra; titulo: string };

export function celdaVentana(s: EstadisticaVentana | null, metrica: MetricaVentana): CeldaVentana {
  if (!s) return { tipo: 'vacia', titulo: SIN_VENTANA };
  if (metrica === 'alza') {
    if (s.positivos === null || s.pctPositivos === null)
      return { tipo: 'vacia', titulo: NO_APLICA_ALZA };
    const pct = s.pctPositivos;
    return {
      tipo: 'alza',
      texto: fmtPctEntero(pct),
      ancho: Math.round(pct * 100),
      tonoBarra: pct >= 0.5 ? 'positivo' : 'aviso',
      detalle: `${s.positivos} de ${s.conDato}`,
      titulo: resumenVentana(s),
    };
  }
  if (metrica === 'caida') {
    const c = s.caida;
    if (!c) return { tipo: 'vacia', titulo: NO_APLICA_CAIDA };
    return {
      tipo: 'caida',
      texto: c.caida < 0 ? fmtPctSigno(c.caida) : 'Sin caídas',
      tono: c.caida < 0 ? 'negativo' : 'neutro',
      detalle:
        c.caida < 0
          ? c.diasRecuperacion === null
            ? 'sin recuperar'
            : `se recuperó en ${c.diasRecuperacion} d`
          : null,
      titulo: resumenCaida(c),
    };
  }
  const v = metrica === 'anual' ? s.ea : s.cambio;
  return { tipo: 'cifra', texto: fmtPctSigno(v), tono: tono(v), titulo: resumenVentana(s) };
}

export const TITULO_TABLA_VENTANAS = 'Cómo le fue en cada ventana';
/** El rótulo antes de la primera fila de comparación */
export const COMPARADO_CON = 'Comparado con';

/** Dónde empiezan las filas de comparación (−1 si no hay) */
export const primeraComparacion = (filas: readonly FilaTabla[]) =>
  filas.findIndex((f) => f.comparacion);

/** Las notas bajo la tabla en la métrica elegida (ninguna en «Por año», que lleva la suya) */
export function notasTablaVentanas(filas: readonly FilaTabla[], metrica: MetricaVentana): string[] {
  if (metrica === 'anios') return [];
  const hayVacias = filas.some((f) => f.stats.some((s) => s === null));
  const comparacionesSinAlza =
    metrica === 'alza' &&
    filas.some((f) => f.comparacion && f.stats.some((s) => s && s.positivos === null));
  const comparacionesSinCaida =
    metrica === 'caida' &&
    filas.some((f) => f.comparacion && f.stats.some((s) => s && s.caida === null));
  const sinRecuperar =
    metrica === 'caida' &&
    filas.some((f) =>
      f.stats.some((s) => s?.caida && s.caida.caida < 0 && s.caida.recuperacion === null),
    );
  return [
    ...(hayVacias ? ['—: la ventana no cabe en el periodo elegido o Contigo no la entrega.'] : []),
    ...(comparacionesSinAlza
      ? [
          'La inflación, las tasas y los mercados no tienen días al alza: se acumulan o llegan sin serie diaria.',
        ]
      : []),
    ...(comparacionesSinCaida
      ? ['La inflación, las tasas y los mercados sin serie diaria no tienen caídas que medir.']
      : []),
    ...(sinRecuperar
      ? ['Sin recuperar: al último dato todavía no vuelve a su punto más alto.']
      : []),
  ];
}

/** Los años que alguna fila tiene completos, del más antiguo al más reciente (hasta 10) */
export const aniosTabla = (filas: readonly FilaTabla[]) =>
  [...new Set(filas.flatMap((f) => (f.anios ?? []).map((a) => a.anio)))]
    .sort((a, b) => a - b)
    .slice(-10);

/** Sin ningún año completo, en lugar de una tabla vacía */
export const SIN_ANIOS =
  'El periodo elegido no tiene ningún año calendario completo. Elige 24 meses o «Desde el inicio» para ver el mejor y el peor año.';

export const NOTA_ANIOS =
  'Solo años completos dentro del periodo elegido; el año en curso está en «Año corrido». —: la serie no cubre ese año completo o no tiene serie diaria. La rentabilidad pasada no garantiza rentabilidades futuras.';

export const SIN_ANIO_COMPLETO = 'El periodo elegido no cubre este año completo para esta serie';

/** Una celda de la vista «Por año» */
export type CeldaAnio =
  | { anio: number; tipo: 'vacia'; titulo: string }
  | {
      anio: number;
      tipo: 'cifra';
      texto: string;
      tono: TonoCifra;
      /** «▲ mejor año» o «▼ peor año» (con dos o más años); null si no es ninguno */
      marca: string | null;
      titulo: string;
    };

/** Las celdas de una fila en la vista «Por año», con su mejor y su peor año marcados */
export function celdasAnios(f: FilaTabla, anios: readonly number[]): CeldaAnio[] {
  const propios = f.anios ?? [];
  const extremos = propios.length >= 2;
  const mejor = extremos ? Math.max(...propios.map((x) => x.cambio)) : null;
  const peor = extremos ? Math.min(...propios.map((x) => x.cambio)) : null;
  return anios.map((a) => {
    const x = propios.find((y) => y.anio === a);
    if (!x) return { anio: a, tipo: 'vacia', titulo: SIN_ANIO_COMPLETO };
    const marca = x.cambio === mejor ? 'mejor' : x.cambio === peor ? 'peor' : null;
    return {
      anio: a,
      tipo: 'cifra',
      texto: fmtPctSigno(x.cambio),
      tono: tono(x.cambio),
      marca: marca === null ? null : marca === 'mejor' ? '▲ mejor año' : '▼ peor año',
      titulo: `${a}: ${fmtPctSigno(x.cambio)}`,
    };
  });
}
