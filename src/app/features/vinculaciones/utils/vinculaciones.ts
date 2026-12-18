import { FiltroVinculacion, Vinculacion, VINCULACIONES } from '@features/vinculaciones/data/vinculaciones.mock';

/** Vinculaciones de la línea elegida; «todo» devuelve todas en su orden. */
export function porLinea(filtro: FiltroVinculacion, lista: readonly Vinculacion[] = VINCULACIONES): readonly Vinculacion[] {
  return filtro === 'todo' ? lista : lista.filter((v) => v.linea === filtro);
}
