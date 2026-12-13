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

/** Los marcados al abrir: los de la misión que se pueden marcar; si no hay ninguno, todos los voluntarios */
export function seleccionInicial(
  contratosMision: readonly string[],
  contratos: readonly ContratoLista[],
): string[] {
  const marcables = contratos.filter((c) => seleccionable(c.producto)).map((c) => c.numero);
  const deLaMision = marcables.filter((n) => contratosMision.includes(n));
  return deLaMision.length ? deLaMision : marcables;
}

/** Lo marcado, sin los contratos que ya no están o no se pueden marcar */
export function seleccionValida(
  marcados: readonly string[],
  contratos: readonly ContratoLista[],
): string[] {
  const marcables = new Set(
    contratos.filter((c) => seleccionable(c.producto)).map((c) => c.numero),
  );
  return [...new Set(marcados)].filter((n) => marcables.has(n));
}

/** Las posiciones de los contratos marcados */
export const deLosContratos = <T extends { contrato: string }>(
  posiciones: readonly T[],
  contratos: readonly string[] | null,
): T[] => (contratos ? posiciones.filter((p) => contratos.includes(p.contrato)) : [...posiciones]);
