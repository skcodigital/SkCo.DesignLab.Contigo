// «Principales primero» y el color del perfil en las listas de portafolios Skandia (la misma regla de Wealth Navigator,
// 17 de diciembre de 2026). Todo sale de dos campos del catálogo de portafolios de Contigo, nunca de una lista de
// nombres: la clasificación (la categoría de Contigo: «FPV - Abiertos», «FPV - Especiales», los FIC…; si no, «Sin
// clasificación») y el perfil del portafolio («Conservador», «Moderado» o «Arriesgado»).
//
// - Tipo (el color): el perfil normalizado. Conservador o Prudente → conservador; Moderado → moderado; Arriesgado o
//   Agresivo → agresivo. «Mayor riesgo», como lo escribe la lista de portafolios de Monitor, también es agresivo. Sin
//   perfil (o uno que no se reconoce), sin tipo y sin punto.
// - Orden: primero la clasificación (FPV - Abiertos, FPV - Especiales, los FIC y el resto); dentro, el perfil
//   (conservador, moderado, agresivo y sin perfil) y, dentro, el orden del propio catálogo (orden estable, sin volver a
//   ordenar por nombre). Lo que no está en el catálogo va al final, en el orden en que llegó.

export type TipoPerfil = 'conservador' | 'moderado' | 'agresivo';

/** Los tipos en el orden de la regla (y de la leyenda) */
export const TIPOS_PERFIL: readonly TipoPerfil[] = ['conservador', 'moderado', 'agresivo'];

export const NOMBRE_TIPO_PERFIL: Readonly<Record<TipoPerfil, string>> = {
  conservador: 'Conservador',
  moderado: 'Moderado',
  agresivo: 'Agresivo',
};

/** El título de la leyenda que acompaña a cada lista con puntos */
export const LEYENDA_PERFIL = 'Color según el perfil del portafolio:';

/** «Perfil conservador»: el título del punto y lo que oye un lector de pantalla */
export const tituloPerfil = (t: TipoPerfil) => `Perfil ${NOMBRE_TIPO_PERFIL[t].toLowerCase()}`;

/** Lo que la regla lee de un portafolio del catálogo */
export interface CamposCatalogo {
  clasificacion: string | null;
  perfil: string | null;
}

/** Mayúsculas, sin tildes y con los espacios (también alrededor del guion) normalizados */
const normal = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s*-\s*/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim();

/** El tipo del perfil de un portafolio; null sin perfil o con uno que no se reconoce («Sin perfil», «NA»…) */
export function tipoPerfil(perfil: string | null | undefined): TipoPerfil | null {
  const t = normal(perfil ?? '');
  if (/\b(CONSERVADOR|PRUDENTE)\b/.test(t)) return 'conservador';
  if (/\bMODERADO\b/.test(t)) return 'moderado';
  if (/\b(ARRIESGADO|AGRESIVO|MAYOR RIESGO)\b/.test(t)) return 'agresivo';
  return null;
}

/** 0 FPV - Abiertos, 1 FPV - Especiales, 2 los FIC (empieza por «FIC»), 3 el resto */
function grupoClasificacion(clasificacion: string | null): number {
  const t = normal(clasificacion ?? '');
  if (t === 'FPV - ABIERTOS') return 0;
  if (t === 'FPV - ESPECIALES') return 1;
  if (t.startsWith('FIC')) return 2;
  return 3;
}

const RANGO_PERFIL: Readonly<Record<TipoPerfil, number>> = {
  conservador: 0,
  moderado: 1,
  agresivo: 2,
};
const rangoPerfil = (perfil: string | null) => {
  const t = tipoPerfil(perfil);
  return t ? RANGO_PERFIL[t] : 3;
};

const llave = (s: string) => s.trim().toUpperCase();

/**
 * Los portafolios con los principales primero. `catalogo`: el catálogo de portafolios en su orden; `claveDe` y
 * `claveDelCatalogo` dan con qué se reconoce un portafolio en el catálogo (el id, o el nombre de Contigo cuando la lista
 * no trae id), sin importar mayúsculas. No cambia la lista que recibe.
 */
export function ordenPrincipales<T, C extends CamposCatalogo>(
  items: readonly T[],
  catalogo: readonly C[],
  claveDe: (item: T) => string,
  claveDelCatalogo: (p: C) => string,
): T[] {
  const enCatalogo = new Map<string, readonly [number, number, number]>();
  catalogo.forEach((p, i) => {
    const k = llave(claveDelCatalogo(p));
    if (!enCatalogo.has(k))
      enCatalogo.set(k, [grupoClasificacion(p.clasificacion), rangoPerfil(p.perfil), i]);
  });
  const fuera = [4, 0, 0] as const;
  return items
    .map((item, j) => ({ item, j, k: enCatalogo.get(llave(claveDe(item))) ?? fuera }))
    .sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2] || a.j - b.j)
    .map((x) => x.item);
}
