/** Un trozo de texto de un resultado del autocompletar, resaltado si coincide con lo escrito */
export interface TrozoResaltado {
  texto: string;
  resaltado: boolean;
}

/**
 * Parte el resultado en trozos para resaltar en negrilla lo escrito (como `ngb-highlight`): sin importar
 * mayúsculas, pero sí las tildes.
 */
export function resaltar(resultado: string, termino: string): TrozoResaltado[] {
  const t = termino.trim().toLowerCase();
  if (!t) return [{ texto: resultado, resaltado: false }];
  const trozos: TrozoResaltado[] = [];
  const minusculas = resultado.toLowerCase();
  let desde = 0;
  let i = minusculas.indexOf(t);
  while (i !== -1) {
    if (i > desde) trozos.push({ texto: resultado.slice(desde, i), resaltado: false });
    trozos.push({ texto: resultado.slice(i, i + t.length), resaltado: true });
    desde = i + t.length;
    i = minusculas.indexOf(t, desde);
  }
  if (desde < resultado.length) trozos.push({ texto: resultado.slice(desde), resaltado: false });
  return trozos;
}
