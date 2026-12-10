import { FiltroHerramienta, Herramienta, HERRAMIENTAS } from '@features/herramientas/data/herramientas.mock';

/** Herramientas del filtro elegido; «todo» devuelve el catálogo completo en su orden. */
export function porCategoria(filtro: FiltroHerramienta, lista: readonly Herramienta[] = HERRAMIENTAS): readonly Herramienta[] {
  return filtro === 'todo' ? lista : lista.filter((h) => h.categoria === filtro);
}
