// Fechas de los datos ficticios del journey. «Hoy» es fijo (16 de noviembre de 2026, el `HOY` del DesignLab): nada
// depende del reloj del navegador. Como en Contigo, la ventana de un periodo termina ayer y el último valor de unidad
// es el del día hábil anterior (los fines de semana no tienen valor de unidad; los festivos no se modelan).
import { PeriodoId } from '../interfaces/contigo';

/** «Hoy» de los datos del journey (yyyy-mm-dd) */
export const HOY_ESTRATEGIA = '2026-11-16';
/** Ayer: hasta donde llega la ventana que se pide a Contigo */
export const AYER_ESTRATEGIA = '2026-11-15';
/** El último día con valor de unidad: el día hábil anterior a hoy */
export const ULTIMO_DIA_HABIL = '2026-11-13';
/** Primer día de la historia simulada de los portafolios y los indicadores */
export const INICIO_HISTORIA = '2012-01-02';

const DIA_MS = 86_400_000;

export const msDe = (fecha: string): number => Date.parse(`${fecha}T00:00:00Z`);
export const isoDe = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export const esHabil = (fecha: string): boolean => {
  const dia = new Date(msDe(fecha)).getUTCDay();
  return dia !== 0 && dia !== 6;
};

/** Días calendario entre dos fechas (b − a) */
export const diasEntre = (a: string, b: string): number => Math.round((msDe(b) - msDe(a)) / DIA_MS);

export const sumarDias = (fecha: string, dias: number): string =>
  isoDe(msDe(fecha) + dias * DIA_MS);

/** La misma fecha `meses` después (negativo: antes), como `setUTCMonth` */
export function sumarMeses(fecha: string, meses: number): string {
  const d = new Date(msDe(fecha));
  d.setUTCMonth(d.getUTCMonth() + meses);
  return isoDe(d.getTime());
}

/** Días hábiles (lunes a viernes) entre dos fechas, incluidas */
export function diasHabiles(desde: string, hasta: string): string[] {
  const salida: string[] = [];
  for (let t = msDe(desde); t <= msDe(hasta); t += DIA_MS) {
    const f = isoDe(t);
    if (esHabil(f)) salida.push(f);
  }
  return salida;
}

let calendario: readonly string[] | null = null;

/** Todos los días hábiles de la historia simulada, del primero al último con valor de unidad */
export function calendarioHistoria(): readonly string[] {
  return (calendario ??= diasHabiles(INICIO_HISTORIA, ULTIMO_DIA_HABIL));
}

/** Índice del primer día hábil del calendario en o después de `fecha` (el largo del calendario si no hay) */
export function indiceDesde(fecha: string): number {
  const c = calendarioHistoria();
  let bajo = 0;
  let alto = c.length;
  while (bajo < alto) {
    const medio = (bajo + alto) >> 1;
    if (c[medio] < fecha) bajo = medio + 1;
    else alto = medio;
  }
  return bajo;
}

/** Índice del último día hábil del calendario en o antes de `fecha` (−1 si no hay) */
export function indiceHasta(fecha: string): number {
  const i = indiceDesde(fecha);
  const c = calendarioHistoria();
  return i < c.length && c[i] === fecha ? i : i - 1;
}

const MESES_PERIODO: Readonly<Record<string, number>> = { '3m': 3, '6m': 6, '12m': 12, '24m': 24 };

/**
 * La ventana de un periodo, como la pide el orquestador a Contigo: termina ayer; «inicio» no tiene fecha de inicio; el
 * año corrido arranca en el cierre del año anterior; un rango personalizado va con sus fechas, hasta ayer como máximo.
 * «ultimo» (desde el último aporte o retiro) se toma como 12 meses, igual que el prototipo de diseño de WN.
 */
export function ventanaDe(periodo: PeriodoId): { desde: string | null; hasta: string } {
  const hasta = AYER_ESTRATEGIA;
  if (periodo === 'inicio') return { desde: null, hasta };
  if (periodo === 'ytd') return { desde: `${Number(hasta.slice(0, 4)) - 1}-12-31`, hasta };
  const rango = /^rango:(\d{4}-\d{2}-\d{2}):(\d{4}-\d{2}-\d{2})$/.exec(periodo);
  if (rango) return { desde: rango[1], hasta: rango[2] < hasta ? rango[2] : hasta };
  return { desde: sumarMeses(hasta, -(MESES_PERIODO[periodo] ?? 12)), hasta };
}
