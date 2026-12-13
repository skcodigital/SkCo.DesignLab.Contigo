// Composición en porcentaje de cualquier cosa que se compare en el journey (el cliente hoy, un portafolio, una mezcla
// Invested o una distribución simulada), por dimensión: clase de activo, calidad, Colombia o exterior y moneda. Se
// arma siempre con composicionCliente (portafolios/composicion-cliente.ts), con las fichas guardadas: lo que no tiene
// ficha o no trae la tabla queda como «sin el dato», nunca se reparte. Determinístico y sin proyecciones: es solo la
// composición. Sin dependencias de la interfaz.
import {
  composicionCliente,
  FAMILIA_GRUPO,
  SIN_FICHA,
  type ComposicionCliente,
  type ContratoComposicion,
  type DimensionComposicion,
  type FichaAnalizada,
} from '../portafolios/composicion-cliente';
import type { GrupoClase } from '../portafolios/analisis-ficha';
import type { PesoMezcla } from '../../interfaces/estrategia';

/** Porcentajes del total (suman 100 con `sinDato`); una parte negativa (derivados) queda negativa */
export interface Reparto {
  partes: Record<string, number>;
  sinDato: number;
}

export const REPARTO_VACIO: Reparto = { partes: {}, sinDato: 100 };

export function repartoDeComposicion(c: ComposicionCliente): Reparto {
  if (!(c.total > 0)) return REPARTO_VACIO;
  const partes: Record<string, number> = {};
  let sinDato = 0;
  for (const p of [...c.partes, ...c.negativas]) {
    const pct = (p.valor / c.total) * 100;
    if (p.id === SIN_FICHA) sinDato += pct;
    else partes[p.id] = (partes[p.id] ?? 0) + pct;
  }
  // Lo que composicionCliente no pinta por pequeño (menos de medio peso) se suma a «sin el dato»
  const suma = Object.values(partes).reduce((t, v) => t + v, 0) + sinDato;
  return { partes, sinDato: sinDato + Math.max(0, 100 - suma) };
}

/** Escala de los saldos ficticios con que se arma la composición de un portafolio o una mezcla */
const ESCALA = 10_000;

/** Un portafolio solo, con su ficha guardada (sin ficha: todo «sin el dato») */
export function repartoDePortafolio(
  id: string,
  fichas: ReadonlyMap<string, FichaAnalizada>,
  dimension: DimensionComposicion,
): Reparto {
  const c = composicionCliente(
    [{ numero: id, nombre: id, portafolios: [{ id, saldo: 100 * ESCALA }] }],
    fichas,
    dimension,
  );
  return repartoDeComposicion(c);
}

/** Una mezcla Invested: los pesos de sus portafolios por la ficha de cada uno */
export function repartoDeMezcla(
  pesos: readonly PesoMezcla[],
  fichas: ReadonlyMap<string, FichaAnalizada>,
  dimension: DimensionComposicion,
): Reparto {
  const contrato: ContratoComposicion = {
    numero: 'mezcla',
    nombre: 'mezcla',
    // Un portafolio sin id no se puede buscar en las fichas: queda «sin el dato»
    portafolios: pesos.map((p, i) => ({ id: p.id ?? `sin-id-${i}`, saldo: p.pct * ESCALA })),
  };
  return repartoDeComposicion(composicionCliente([contrato], fichas, dimension));
}

/** Varias composiciones con su peso (los pesos suman 100) */
export function combinar(items: readonly { reparto: Reparto; pct: number }[]): Reparto {
  const total = items.reduce((t, x) => t + x.pct, 0);
  if (!(total > 0)) return REPARTO_VACIO;
  const partes: Record<string, number> = {};
  let sinDato = 0;
  for (const { reparto, pct } of items) {
    const w = pct / total;
    for (const [k, v] of Object.entries(reparto.partes)) partes[k] = (partes[k] ?? 0) + v * w;
    sinDato += reparto.sinDato * w;
  }
  return { partes, sinDato };
}

/** Diferencia en puntos porcentuales (b − a) de cada parte */
export function diferencia(a: Reparto, b: Reparto): Record<string, number> {
  const ids = new Set([...Object.keys(a.partes), ...Object.keys(b.partes)]);
  return Object.fromEntries([...ids].map((k) => [k, (b.partes[k] ?? 0) - (a.partes[k] ?? 0)]));
}

/** Renta variable y renta fija de un reparto por clase de activo */
export function familias(clase: Reparto): { rentaVariable: number; rentaFija: number } {
  const de = (familia: string) =>
    Object.entries(clase.partes)
      .filter(([id]) => FAMILIA_GRUPO[id as GrupoClase] === familia)
      .reduce((t, [, v]) => t + v, 0);
  return { rentaVariable: de('Renta variable'), rentaFija: de('Renta fija') };
}

/** En monedas distintas al peso (del reparto por moneda); null si nada tiene el dato */
export const monedaExtranjera = (moneda: Reparto): number | null =>
  moneda.sinDato >= 99.99
    ? null
    : Object.entries(moneda.partes)
        .filter(([id]) => id !== 'cop')
        .reduce((t, [, v]) => t + v, 0);

/** Asignación del simulador: porcentajes entre 0 y 100 que suman 100 */
export const asignacionValida = (pcts: readonly number[]): boolean =>
  pcts.length > 0 &&
  pcts.every((p) => Number.isFinite(p) && p >= 0 && p <= 100) &&
  Math.abs(pcts.reduce((t, p) => t + p, 0) - 100) < 0.01;
