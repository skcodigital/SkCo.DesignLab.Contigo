import { opcionesCat } from '../../../../utils/fondos';

const BUSCADORES = new Map<string, (termino: string) => readonly string[]>();

/**
 * Sugerencias del «Nombre específico» de un producto renovable: todas sus instancias si no hay texto, si no las que
 * lo contienen (máximo 10). Una función por producto, siempre la misma.
 */
export function buscadorCat(producto: string): (termino: string) => readonly string[] {
  let buscar = BUSCADORES.get(producto);
  if (!buscar) {
    const etiquetas = opcionesCat(producto).map((o) => o.label);
    buscar = (termino: string) => {
      const t = termino.trim().toLowerCase();
      return (t ? etiquetas.filter((e) => e.toLowerCase().includes(t)) : etiquetas).slice(0, 10);
    };
    BUSCADORES.set(producto, buscar);
  }
  return buscar;
}
