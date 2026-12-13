/** Un tramo de un texto con partes en negrilla */
export interface TramoTexto {
  texto: string;
  resaltado: boolean;
}

/**
 * Parte un texto armado por la lógica en tramos para pintar en negrilla las cifras que Wealth Navigator resalta
 * («Sobre **$495,5 M** voluntarios…»). Busca cada parte en orden, después de la anterior; la que no aparece se omite.
 */
export function resaltar(texto: string, partes: readonly string[]): TramoTexto[] {
  const tramos: TramoTexto[] = [];
  let desde = 0;
  for (const p of partes) {
    const i = p ? texto.indexOf(p, desde) : -1;
    if (i < 0) continue;
    if (i > desde) tramos.push({ texto: texto.slice(desde, i), resaltado: false });
    tramos.push({ texto: p, resaltado: true });
    desde = i + p.length;
  }
  if (desde < texto.length) tramos.push({ texto: texto.slice(desde), resaltado: false });
  return tramos;
}
