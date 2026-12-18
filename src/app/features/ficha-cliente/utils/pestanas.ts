import { PanelFicha, PanelProducto, PestanaFichaId, PestanaProducto, PestanaProductoId } from '../interfaces/pestanas';
import { DetalleProducto, TipoProducto } from '../interfaces/productos';
import { PESTANA_POR_DEFECTO, PESTANAS_FICHA, PESTANAS_PRODUCTO } from '../constants/pestanas';

/** Convierte el query param `?tab=` en una pestaña válida (si no existe, Productos). */
export function normalizarPestana(valor: string | null | undefined): PestanaFichaId {
  return PESTANAS_FICHA.find((p) => p.id === valor)?.id ?? PESTANA_POR_DEFECTO;
}

/** Las pestañas sin contenido propio comparten el panel vacío "en construcción". */
export function panelDePestana(id: PestanaFichaId): PanelFicha {
  return id === 'copiloto' || id === 'productos' || id === 'recomendacion' || id === 'documentos' ? id : 'otros';
}

/** Convierte el query param `?tipo=` de la ficha del producto (por defecto, Multifund). */
export function normalizarTipoProducto(valor: string | null | undefined): TipoProducto {
  return valor === 'fic' || valor === 'cpa' ? valor : 'mf';
}

/** Secciones que muestra cada producto, con la etiqueta de Cuentas propia del producto. */
export function pestanasDeProducto(producto: DetalleProducto): PestanaProducto[] {
  return PESTANAS_PRODUCTO.filter((p) => !p.tipos || p.tipos.includes(producto.tipo)).map((p) =>
    p.id === 'cuentas' ? { ...p, etiqueta: producto.etiquetaCuentas } : p,
  );
}

/** Composición tiene panel propio; Movimientos en el FIC (tabla) y en el CPA (tarjetas); el resto, panel vacío. */
export function panelDeProducto(id: PestanaProductoId, tipo: TipoProducto): PanelProducto {
  if (id === 'composicion') return 'composicion';
  if (id === 'inmuebles') return 'inmuebles';
  if (id === 'ingresos') return 'ingresos';
  if (id === 'detalles' && tipo === 'cpa') return 'detalles-cpa';
  if (id === 'detalles' && tipo === 'mf') return 'detalles-mf';
  if (id === 'cuentas' && tipo === 'cpa') return 'cuentas-cpa';
  if (id === 'retenciones' && tipo === 'cpa') return 'retenciones-cpa';
  if (id !== 'movimientos') return 'otros';
  if (tipo === 'fic') return 'movimientos';
  return tipo === 'cpa' ? 'movimientos-cpa' : 'movimientos-mf';
}

/** Sección con la que abre cada producto: el CPA no tiene Composición y saldos, abre en Inmuebles. */
export function seccionInicial(tipo: TipoProducto): PestanaProductoId {
  return tipo === 'cpa' ? 'inmuebles' : 'composicion';
}
