import { COLUMNAS, COLUMNAS_POR_DEFECTO, ColumnaVista, IdColumna } from '../data/columnas';

/** Muestra u oculta una columna. */
export function alternarColumna(cols: readonly ColumnaVista[], id: IdColumna): ColumnaVista[] {
  return cols.map((c) => (c.id === id ? { ...c, visible: !c.visible } : c));
}

/** Mueve una columna una posición hacia arriba (-1) o hacia abajo (+1); en los extremos no hace nada. */
export function moverColumna(cols: readonly ColumnaVista[], id: IdColumna, paso: -1 | 1): ColumnaVista[] {
  const i = cols.findIndex((c) => c.id === id);
  const j = i + paso;
  if (i < 0 || j < 0 || j >= cols.length) return [...cols];
  const out = [...cols];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** Marca todas las columnas como visibles, sin cambiar el orden. */
export function mostrarTodas(cols: readonly ColumnaVista[]): ColumnaVista[] {
  return cols.map((c) => ({ ...c, visible: true }));
}

/**
 * Lee una configuración guardada y la sanea: descarta columnas que ya no existen o repetidas
 * y agrega al final, visibles, las columnas nuevas que no estaban guardadas.
 */
export function sanearColumnas(guardadas: unknown): ColumnaVista[] {
  if (!Array.isArray(guardadas)) return [...COLUMNAS_POR_DEFECTO];
  const validas = new Set<string>(COLUMNAS.map((c) => c.id));
  const vistas = new Set<string>();
  const out: ColumnaVista[] = [];
  for (const g of guardadas) {
    const id = (g as { id?: unknown })?.id;
    if (typeof id !== 'string' || !validas.has(id) || vistas.has(id)) continue;
    vistas.add(id);
    out.push({ id: id as IdColumna, visible: (g as { visible?: unknown }).visible !== false });
  }
  for (const c of COLUMNAS_POR_DEFECTO) if (!vistas.has(c.id)) out.push(c);
  return out;
}
