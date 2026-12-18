// Los contratos sobre los que va la conversación (1 de diciembre de 2026): la lista estándar de contratos del cliente
// para avanzar en un journey. Cada contrato de pensión voluntaria o FIC se puede marcar; las obligatorias y las
// cesantías se ven pero no se marcan. Al abrir vienen marcados los de la misión; si la misión no trae ninguno que se
// pueda marcar, todos los voluntarios. El resto del journey (Portafolio, Alternativas, Conversación) usa solo lo marcado.
// Sin dependencias de la interfaz.
import { esVoluntario } from './posiciones';

export type TipoProducto = 'voluntaria' | 'fic' | 'obligatoria' | 'cesantias' | 'otro';

export function tipoProducto(producto: string | null | undefined): TipoProducto {
  const p = (producto ?? '').trim().toUpperCase();
  if (/^FIC/.test(p)) return 'fic';
  if (/^(MFUND|FPV)/.test(p)) return 'voluntaria';
  if (/CES/.test(p)) return 'cesantias';
  if (/^(FPOB|OBL|POB)|OBLIG/.test(p)) return 'obligatoria';
  return 'otro';
}

export const NOMBRE_TIPO_PRODUCTO: Record<TipoProducto, string> = {
  voluntaria: 'Pensión voluntaria',
  fic: 'Fondo de inversión colectiva',
  obligatoria: 'Pensión obligatoria',
  cesantias: 'Cesantías',
  otro: 'Otro producto',
};

/** Se puede marcar para la conversación: solo pensión voluntaria y FIC (donde se exploran alternativas) */
export const seleccionable = (producto: string | null | undefined) => esVoluntario(producto);

export interface ContratoLista {
  numero: string;
  producto: string;
}

/** Todos los contratos que se pueden elegir (pensión voluntaria y FIC) */
export const voluntariosDe = (contratos: readonly ContratoLista[]) =>
  contratos.filter((c) => seleccionable(c.producto)).map((c) => c.numero);

/**
 * El contrato elegido al abrir (uno solo, como en el acompañamiento en el retiro): el primero de la misión que se pueda
 * elegir; si no hay, el `preferido` (el menos diversificado); si no, el primero que se pueda elegir
 */
export function seleccionInicial(
  contratosMision: readonly string[],
  contratos: readonly ContratoLista[],
  preferido?: string | null,
): string[] {
  const marcables = voluntariosDe(contratos);
  const elegido =
    marcables.find((n) => contratosMision.includes(n)) ??
    (preferido && marcables.includes(preferido) ? preferido : marcables[0]);
  return elegido ? [elegido] : [];
}

/** Lo marcado, sin los contratos que ya no están o no se pueden marcar */
export function seleccionValida(
  marcados: readonly string[],
  contratos: readonly ContratoLista[],
): string[] {
  const marcables = new Set(
    contratos.filter((c) => seleccionable(c.producto)).map((c) => c.numero),
  );
  // Uno solo: lo guardado cuando se podían marcar varios se queda con el primero
  return [...new Set(marcados)].filter((n) => marcables.has(n)).slice(0, 1);
}

/** Las posiciones de los contratos marcados */
export const deLosContratos = <T extends { contrato: string }>(
  posiciones: readonly T[],
  contratos: readonly string[] | null,
): T[] => (contratos ? posiciones.filter((p) => contratos.includes(p.contrato)) : [...posiciones]);
