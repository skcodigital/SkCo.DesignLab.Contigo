// Qué saldría y qué entraría de cada portafolio si el cliente pasara de lo que tiene hoy a una distribución (validación
// con asesores de diciembre de 2026, lote 3): el saldo de hoy de los contratos marcados repartido con los porcentajes
// de la distribución. Son montos aproximados con el saldo de hoy: no incluyen costos de traslado, retenciones ni
// impuestos, y lo que se mueva de verdad depende del valor de unidad del día en que se procese. Sin dependencias de la
// interfaz.
import { redondear, type Pesos } from './propuesta';

export interface Movimiento {
  /** Portafolio (id en mayúsculas) */
  id: string;
  /** Saldo de hoy */
  hoy: number;
  /** Saldo con la distribución */
  despues: number;
  /** despues − hoy: negativo sale, positivo entra; 0 sin cambio */
  cambio: number;
  /** Parte del total hoy y con la distribución (0 a 100) */
  pctHoy: number;
  pctDespues: number;
}

export interface Movimientos {
  /** Primero lo que sale, luego lo que entra (de mayor a menor) y al final lo que no cambia */
  filas: Movimiento[];
  total: number;
  /** Lo que saldría, en positivo */
  sale: number;
  entra: number;
}

/** Diferencias de menos de medio punto se toman como sin cambio */
export const PUNTOS_SIN_CAMBIO = 0.5;

export function movimientosDistribucion(
  saldos: Readonly<Record<string, number>>,
  propuesta: Pesos,
): Movimientos | null {
  const hoy = new Map<string, number>();
  for (const [id, s] of Object.entries(saldos))
    if (Number.isFinite(s) && s > 0)
      hoy.set(id.toUpperCase(), (hoy.get(id.toUpperCase()) ?? 0) + s);
  const prop = new Map<string, number>();
  for (const [id, p] of Object.entries(propuesta))
    if (Number.isFinite(p) && p > 0)
      prop.set(id.toUpperCase(), (prop.get(id.toUpperCase()) ?? 0) + p);
  const total = [...hoy.values()].reduce((t, s) => t + s, 0);
  const sumaProp = [...prop.values()].reduce((t, p) => t + p, 0);
  if (!(total > 0) || !(sumaProp > 0)) return null;
  // El constructor arranca con la distribución de hoy en enteros (hasta un punto de diferencia por portafolio): dejar
  // un porcentaje como venía no es mover plata
  const hoyEnteros = Math.abs(sumaProp - 100) < 0.01 ? redondear(Object.fromEntries(hoy)) : {};
  const filas = [...new Set([...hoy.keys(), ...prop.keys()])].map((id): Movimiento => {
    const s = hoy.get(id) ?? 0;
    const pctHoy = (s / total) * 100;
    const pctDespues = ((prop.get(id) ?? 0) / sumaProp) * 100;
    const comoHoy = id in hoyEnteros && hoyEnteros[id] === prop.get(id);
    if (comoHoy || Math.abs(pctDespues - pctHoy) < PUNTOS_SIN_CAMBIO)
      return { id, hoy: s, despues: s, cambio: 0, pctHoy, pctDespues: pctHoy };
    const despues = (total * pctDespues) / 100;
    return { id, hoy: s, despues, cambio: despues - s, pctHoy, pctDespues };
  });
  const grupo = (m: Movimiento) => (m.cambio < 0 ? 0 : m.cambio > 0 ? 1 : 2);
  filas.sort(
    (a, b) =>
      grupo(a) - grupo(b) ||
      Math.abs(b.cambio) - Math.abs(a.cambio) ||
      b.hoy - a.hoy ||
      a.id.localeCompare(b.id),
  );
  return {
    filas,
    total,
    sale: filas.reduce((t, m) => t + Math.max(0, -m.cambio), 0),
    entra: filas.reduce((t, m) => t + Math.max(0, m.cambio), 0),
  };
}
