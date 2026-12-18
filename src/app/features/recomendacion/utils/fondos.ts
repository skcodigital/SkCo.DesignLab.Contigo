import {
  DOCUMENTOS_CAT,
  DOCUMENTOS_PRODUCTO,
  OPCIONES_CAT_12,
  OPCIONES_CAT_6,
  OPCIONES_FIC_CAT,
} from '../data/documentos';
import type { OpcionCat } from '../data/documentos';
import { PRODUCTOS_SIN_PROSPECTO, REQUISITOS_PRODUCTO } from '../data/fondos';
import type { FilaFondo } from '../data/fondos';
import { TEXTOS_ASISTENTE } from '../constants/textos-asistente';

export type LineaProducto = 'FVP' | 'Fiduciaria' | 'Otro';

/** Llave con la que se guarda la selección: el código del fondo si lo tiene, si no su nombre */
export const llaveFondo = (fila: FilaFondo): string => fila[4] ?? fila[1];

/** Nombre visible a partir de la llave guardada (código o nombre) */
export const nombreDeLlave = (filas: readonly FilaFondo[], llave: string): string =>
  filas.find((f) => llaveFondo(f) === llave)?.[1] ?? llave;

/** Nombres de los productos que exigen indicar su instancia específica (los CAT renovables) */
export const nombresRenovables = (filas: readonly FilaFondo[]): Set<string> =>
  new Set(filas.filter((f) => f[3]).map((f) => f[1]));

/** Instancias posibles del «Nombre específico» de un producto renovable */
export function opcionesCat(nombre: string): readonly OpcionCat[] {
  if (nombre === 'Especial Skandia CAT 6 meses') return OPCIONES_CAT_6;
  if (nombre === 'Especial Skandia CAT 12 meses') return OPCIONES_CAT_12;
  if (nombre === 'FIC Cerrado Skandia CAT') return OPCIONES_FIC_CAT;
  return [];
}

export const etiquetaCat = (opciones: readonly OpcionCat[], id: string | undefined): string =>
  id ? (opciones.find((o) => o.idFund === id)?.label ?? id) : '';

export const idCat = (opciones: readonly OpcionCat[], etiqueta: string | undefined): string =>
  etiqueta ? (opciones.find((o) => o.label === etiqueta)?.idFund ?? etiqueta) : '';

/** Documento base exigible según la línea del producto */
export function documentosBase(linea: LineaProducto): string[] {
  const t = TEXTOS_ASISTENTE.requisitos;
  if (linea === 'Fiduciaria') return [t.prospecto, t.reglamentoFiduciaria];
  if (linea === 'FVP') return [t.prospectoFvp];
  return [t.prospecto, t.reglamentoOtro];
}

/**
 * Requisitos documentales de un producto: los de su línea más los propios del producto. Única fuente de verdad: la
 * usan la tabla de requisitos y la validación (si no coinciden, un requisito queda imposible de cumplir).
 */
export function requisitosDe(linea: LineaProducto, producto: string): string[] {
  const base = PRODUCTOS_SIN_PROSPECTO.has(producto)
    ? documentosBase(linea).filter((r) => !r.startsWith('Prospecto'))
    : documentosBase(linea);
  return base.concat(REQUISITOS_PRODUCTO[producto] ?? []);
}

export interface EnlaceDocumento {
  label: 'Prospecto' | 'Reglamento';
  url: string;
}

/** Prospecto y reglamento públicos de un producto; los CAT necesitan la instancia elegida para resolverlo */
export function enlacesDe(producto: string, idCatElegido?: string): EnlaceDocumento[] {
  const docs = (idCatElegido && DOCUMENTOS_CAT[idCatElegido]) || DOCUMENTOS_PRODUCTO[producto];
  if (!docs) return [];
  const enlaces: EnlaceDocumento[] = [];
  if (docs.p) enlaces.push({ label: 'Prospecto', url: docs.p });
  if (docs.r) enlaces.push({ label: 'Reglamento', url: docs.r });
  return enlaces;
}

/** El requisito ya dice si es «Prospecto…» o «Reglamento…»: de ahí sale el enlace que le corresponde */
export function enlaceDeRequisito(
  enlaces: readonly EnlaceDocumento[],
  requisito: string,
): string | undefined {
  const tipo = requisito.toLowerCase().startsWith('reglamento') ? 'reglamento' : 'prospecto';
  return enlaces.find((e) => e.label.toLowerCase() === tipo)?.url;
}
