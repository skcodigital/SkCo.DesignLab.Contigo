// Diversificación de cada contrato (14 de diciembre de 2026): cómo se reparte su saldo entre clases de activo según las
// fichas técnicas de sus portafolios. Sirve para comparar contratos en la etapa Opciones: cuál está más diversificado y
// cuál menos. Lógica pura, sin I/O.
import { COLOR_FAMILIA as COLOR_GRANDES_GRUPOS, COLOR_SIN_FICHA } from '../portafolios/colores';
import type { Reparto } from './reparto';

/**
 * Las familias de la vista «Grandes grupos» de «En qué está invertido» (composicion-cliente), con sus mismos nombres y
 * colores (tema → paleta de gráficas de la librería): renta fija, renta variable, liquidez, alternativos, cripto,
 * derivados y otras, y lo que no tiene ficha
 */
export const COLOR_FAMILIA = {
  'Renta fija': COLOR_GRANDES_GRUPOS['renta-fija'],
  'Renta variable': COLOR_GRANDES_GRUPOS['renta-variable'],
  Liquidez: COLOR_GRANDES_GRUPOS.liquidez,
  Alternativos: COLOR_GRANDES_GRUPOS.alternativos,
  'Bitcoin y cripto': COLOR_GRANDES_GRUPOS.cripto,
  'Derivados y otras': COLOR_GRANDES_GRUPOS.otros,
  'Sin dato': COLOR_SIN_FICHA,
} as const;
export type Familia = keyof typeof COLOR_FAMILIA;

export interface Segmento {
  etiqueta: Familia;
  /** % del saldo (0–100) */
  pct: number;
  color: string;
}

const ORDEN: readonly Familia[] = [
  'Renta fija',
  'Renta variable',
  'Liquidez',
  'Alternativos',
  'Bitcoin y cripto',
  'Derivados y otras',
  'Sin dato',
];

/** Como familiaCliente de composicion-cliente: rf-* y rv-* juntos; liquidez, alternativos y cripto aparte; lo demás en otras */
const familiaDe = (id: string): Familia =>
  id.startsWith('rf-')
    ? 'Renta fija'
    : id.startsWith('rv-')
      ? 'Renta variable'
      : id === 'liquidez'
        ? 'Liquidez'
        : id === 'alternativos'
          ? 'Alternativos'
          : id === 'cripto'
            ? 'Bitcoin y cripto'
            : 'Derivados y otras';

/** Las cinco familias que se ven siempre en la leyenda de las fichas de contrato, aunque estén en 0 % */
const BASE: readonly Familia[] = ['Renta fija', 'Renta variable', 'Liquidez', 'Alternativos', 'Derivados y otras'];

/**
 * El saldo por familia, sin las de menos de 0,5 %. `conBase`: las cinco familias base siempre (en 0 % si no tiene),
 * como los tramos en $0 de las fichas del retiro
 */
export function segmentosFamilia(clase: Reparto, conBase = false): Segmento[] {
  const suma = new Map<Familia, number>();
  for (const [id, v] of Object.entries(clase.partes)) {
    if (v > 0) suma.set(familiaDe(id), (suma.get(familiaDe(id)) ?? 0) + v);
  }
  if (clase.sinDato >= 0.5) suma.set('Sin dato', clase.sinDato);
  return ORDEN.filter((f) => (suma.get(f) ?? 0) >= 0.5 || (conBase && BASE.includes(f))).map((f) => ({
    etiqueta: f,
    pct: suma.get(f) ?? 0,
    color: COLOR_FAMILIA[f],
  }));
}

/**
 * Índice de diversificación: el número efectivo de clases de activo (1 / suma de los pesos al cuadrado), sobre lo que
 * tiene ficha. 1 = todo en una sola clase; más alto = más repartido. null si no hay datos.
 */
export function indiceDiversificacion(clase: Reparto): number | null {
  const pesos = Object.values(clase.partes).filter((v) => v > 0);
  const total = pesos.reduce((s, v) => s + v, 0);
  if (!(total > 0)) return null;
  return 1 / pesos.reduce((s, v) => s + (v / total) ** 2, 0);
}

/** Las clases de activo con al menos 1 % del saldo */
export const clasesConPeso = (clase: Reparto) =>
  Object.values(clase.partes).filter((v) => v >= 1).length;

export type NivelDiversificacion = 'mas' | 'menos';

export const ETIQUETA_DIVERSIFICACION: Record<NivelDiversificacion, string> = {
  mas: 'Más diversificado',
  menos: 'Menos diversificado',
};

export const AYUDA_DIVERSIFICACION =
  'Compara cómo se reparte el saldo de cada contrato entre clases de activo, según las fichas técnicas de sus portafolios.';

/**
 * El de mayor y el de menor valor, entre los que tienen dato. Con menos de dos o si quedan casi iguales (`umbral`),
 * ninguno lleva etiqueta.
 */
export function extremos(
  items: readonly { numero: string; valor: number | null }[],
  umbral: number,
): Map<string, NivelDiversificacion> {
  const con = items.filter((c): c is { numero: string; valor: number } => c.valor !== null);
  const r = new Map<string, NivelDiversificacion>();
  if (con.length < 2) return r;
  const orden = [...con].sort((a, b) => a.valor - b.valor);
  const menos = orden[0];
  const mas = orden[orden.length - 1];
  if (mas.valor - menos.valor < umbral) return r;
  r.set(mas.numero, 'mas');
  r.set(menos.numero, 'menos');
  return r;
}

/** El contrato más diversificado y el menos, entre los que tienen dato */
export const nivelesDiversificacion = (
  contratos: readonly { numero: string; indice: number | null }[],
) => extremos(contratos.map((c) => ({ numero: c.numero, valor: c.indice })), 0.05);

// --- Desempeño de cada contrato ---

export const ETIQUETA_DESEMPENO: Record<NivelDiversificacion, string> = {
  mas: 'Mejor desempeño',
  menos: 'Menor desempeño',
};

export const AYUDA_DESEMPENO =
  'TIR de los últimos 12 meses del contrato: la de sus portafolios, ponderada por su saldo. La rentabilidad pasada no garantiza rentabilidades futuras.';

/** La TIR del contrato: la de sus portafolios ponderada por saldo; null si ninguno la trae */
export function tirPonderada(filas: readonly { saldo: number; tirPct: number | null }[]): number | null {
  const con = filas.filter((f) => f.tirPct !== null && f.saldo > 0);
  const total = con.reduce((s, f) => s + f.saldo, 0);
  return total > 0 ? con.reduce((s, f) => s + (f.tirPct as number) * f.saldo, 0) / total : null;
}

/** El contrato con mejor desempeño y el de menor, entre los que tienen TIR (diferencia de al menos 0,1 puntos) */
export const nivelesDesempeno = (contratos: readonly { numero: string; tir: number | null }[]) =>
  extremos(contratos.map((c) => ({ numero: c.numero, valor: c.tir })), 0.1);

/** El menos diversificado (con dato): el contrato que se propone revisar primero. null si no hay datos */
export function menosDiversificado(
  contratos: readonly { numero: string; indice: number | null }[],
): string | null {
  const con = contratos.filter((c): c is { numero: string; indice: number } => c.indice !== null);
  if (!con.length) return null;
  return [...con].sort((a, b) => a.indice - b.indice)[0].numero;
}
