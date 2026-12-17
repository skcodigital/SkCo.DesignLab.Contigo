// El objetivo al que se asocia la revisión (1 de diciembre de 2026, función opcional): uno de los objetivos que ya
// tiene el cliente o uno nuevo con tipo, meta en pesos y fecha. Muestra cuánto representa hoy el saldo de los contratos
// marcados frente a la meta y cuánto tiempo falta. Es una comparación de hoy: no proyecta rentabilidad ni calcula
// aportes. Sin dependencias de la interfaz.
import { ESTADO_OBJETIVO_CLIENTE, type EstadoObjetivoCliente } from '../../constants/textos';
import type { ObjetivoRevision } from '../../interfaces/valores';

export const TIPOS_OBJETIVO = [
  { id: 'retiro', nombre: 'Retiro o pensión' },
  { id: 'vivienda', nombre: 'Vivienda' },
  { id: 'educacion', nombre: 'Educación' },
  { id: 'viaje', nombre: 'Viaje' },
  { id: 'emergencia', nombre: 'Fondo de emergencia' },
  { id: 'otro', nombre: 'Otro' },
] as const;
export type TipoObjetivo = (typeof TIPOS_OBJETIVO)[number]['id'];

/** El objetivo al que se asocia la revisión (su forma está en interfaces/valores.ts) */
export type { ObjetivoRevision };

/**
 * El objetivo guardado en la conversación, solo con «Objetivo del cliente» en 'activo' (`ESTADO_OBJETIVO_CLIENTE` en
 * constants/textos.ts). En «Muy pronto» u oculto, null: nada lee ni muestra un objetivo guardado
 */
export const objetivoGuardado = (
  objetivo: ObjetivoRevision | null | undefined,
  estado: EstadoObjetivoCliente = ESTADO_OBJETIVO_CLIENTE,
): ObjetivoRevision | null => (estado === 'activo' ? (objetivo ?? null) : null);

export type Horizonte = 'corto' | 'mediano' | 'largo';

/** Corto: menos de 3 años; mediano: de 3 a 7; largo: más de 7 */
export const horizonteDe = (meses: number): Horizonte =>
  meses < 36 ? 'corto' : meses <= 84 ? 'mediano' : 'largo';

export const NOMBRE_HORIZONTE: Record<Horizonte, string> = {
  corto: 'corto plazo (menos de 3 años)',
  mediano: 'mediano plazo (3 a 7 años)',
  largo: 'largo plazo (más de 7 años)',
};

export interface AvanceObjetivo {
  /** % de la meta que representa hoy el saldo (sin tope: puede pasar de 100) */
  pct: number | null;
  /** Lo que falta para la meta con el saldo de hoy (0 si ya la cubre) */
  faltante: number | null;
  /** Meses completos hasta la fecha (null sin fecha; negativo si ya pasó) */
  meses: number | null;
  horizonte: Horizonte | null;
}

export function mesesEntre(desde: string, hasta: string): number {
  const [a1, m1, d1] = desde.slice(0, 10).split('-').map(Number) as [number, number, number];
  const [a2, m2, d2] = hasta.slice(0, 10).split('-').map(Number) as [number, number, number];
  return (a2 - a1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0);
}

export function avanceObjetivo(
  o: Pick<ObjetivoRevision, 'meta' | 'fecha'>,
  saldo: number,
  hoy: string,
): AvanceObjetivo {
  const meta = o.meta && o.meta > 0 ? o.meta : null;
  const meses = o.fecha ? mesesEntre(hoy, o.fecha) : null;
  return {
    pct: meta ? (saldo / meta) * 100 : null,
    faltante: meta ? Math.max(0, meta - saldo) : null,
    meses,
    horizonte: meses !== null && meses >= 0 ? horizonteDe(meses) : null,
  };
}

/** «4 años y 3 meses», «8 meses», «menos de un mes» */
export function textoPlazo(meses: number): string {
  if (meses < 1) return 'menos de un mes';
  const a = Math.floor(meses / 12);
  const m = meses % 12;
  const ta = a ? `${a} ${a === 1 ? 'año' : 'años'}` : '';
  const tm = m ? `${m} ${m === 1 ? 'mes' : 'meses'}` : '';
  return [ta, tm].filter(Boolean).join(' y ');
}
