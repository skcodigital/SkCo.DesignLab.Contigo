// «Principales primero», el color del perfil y qué se puede agregar en las listas de portafolios Skandia (la misma regla
// de Wealth Navigator, ajustada el 17 de diciembre de 2026 con el catálogo de Contigo). Todo sale de campos del
// catálogo de portafolios de Contigo, nunca de una lista de nombres: la clasificación (la categoría de Contigo:
// «FPV - Abiertos», «FPV - Especiales», «FPV - CAT», los FIC, «Pensiones obligatorias», «Cesantías», «Seguros»,
// «Sin clasificación»…), el perfil del portafolio («Conservador», «Moderado», «Agresivo», a veces «Arriesgado»; «NA» sin
// perfil), el nombre comercial y la fecha del último valor de unidad.
//
// - Tipo (el color): el perfil normalizado. Conservador o Prudente → conservador; Moderado → moderado; Agresivo o
//   Arriesgado → agresivo. «Mayor riesgo», como lo escribe la lista de portafolios de Monitor, también es agresivo. Sin
//   perfil («NA», «Sin perfil» o uno que no se reconoce), sin tipo y sin punto.
// - Orden: primero la clasificación (0 FPV - Abiertos, 1 FPV - Especiales, 2 FPV - CAT, 3 los FIC, 4 el resto); dentro,
//   el perfil (conservador, moderado, agresivo y sin perfil) y, dentro, el nombre comercial sin el prefijo FPV o FVP,
//   sin importar tildes ni mayúsculas y con los números en su orden (Intl.Collator «es»). Lo que no está en el catálogo
//   va al final, en el orden en que llegó.
// - Qué se puede agregar a una estrategia: los de los grupos 0 a 3 (FPV abiertos, especiales y CAT, y FIC) con valor de
//   unidad en los últimos 30 días (sin fecha, se ofrece).

import { nombreSimple } from './nombres';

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

/** Lo que la regla de orden lee de un portafolio del catálogo */
export interface CamposCatalogo {
  /** Nombre en Contigo («FPV Acciones USA / FPV_USAAcciones» o «FPV Acciones USA») */
  nombre: string;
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

/** El tipo del perfil de un portafolio; null sin perfil o con uno que no se reconoce («NA», «Sin perfil»…) */
export function tipoPerfil(perfil: string | null | undefined): TipoPerfil | null {
  const t = normal(perfil ?? '');
  if (/\b(CONSERVADOR|PRUDENTE)\b/.test(t)) return 'conservador';
  if (/\bMODERADO\b/.test(t)) return 'moderado';
  if (/\b(AGRESIVO|ARRIESGADO|MAYOR RIESGO)\b/.test(t)) return 'agresivo';
  return null;
}

/**
 * 0 FPV - Abiertos, 1 FPV - Especiales, 2 FPV - CAT, 3 los FIC (empieza por «FIC»), 4 el resto (Pensiones obligatorias,
 * Cesantías, Seguros, Sin clasificación o sin clasificación)
 */
export function grupoClasificacion(clasificacion: string | null | undefined): number {
  const t = normal(clasificacion ?? '');
  if (t === 'FPV - ABIERTOS') return 0;
  if (t === 'FPV - ESPECIALES') return 1;
  if (t === 'FPV - CAT') return 2;
  if (t.startsWith('FIC')) return 3;
  return 4;
}

/** Último grupo que se puede agregar a una estrategia (los FIC) */
const ULTIMO_GRUPO_AGREGABLE = 3;

/** Los días hacia atrás en los que tiene que haber valor de unidad para ofrecer un portafolio */
export const DIAS_VALOR_UNIDAD = 30;

const DIA_MS = 86_400_000;
const fechaUtc = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);

/**
 * Si un portafolio se puede agregar a una estrategia: FPV abierto, especial o CAT, o FIC (grupos 0 a 3), con valor de
 * unidad en los últimos 30 días contados hasta `hoy`. Sin fecha (o con una que no se lee), se ofrece. Fechas AAAA-MM-DD.
 * No mira si está cerrado: los cerrados se siguen viendo en la lista, deshabilitados.
 */
export function sePuedeAgregar(
  p: { clasificacion: string | null; ultimoValor: string | null },
  hoy: string,
): boolean {
  if (grupoClasificacion(p.clasificacion) > ULTIMO_GRUPO_AGREGABLE) return false;
  const dias = p.ultimoValor ? (fechaUtc(hoy) - fechaUtc(p.ultimoValor)) / DIA_MS : NaN;
  return Number.isNaN(dias) || dias <= DIAS_VALOR_UNIDAD;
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

/** Sin importar tildes ni mayúsculas, y «CAT 6» antes de «CAT 12» */
const COMPARAR_NOMBRES = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

const llave = (s: string) => s.trim().toUpperCase();

interface Posicion {
  grupo: number;
  rango: number;
  nombre: string;
}

/**
 * Los portafolios con los principales primero. `catalogo`: el catálogo de portafolios; `claveDe` y `claveDelCatalogo`
 * dan con qué se reconoce un portafolio en el catálogo (el id, o el nombre de Contigo cuando la lista no trae id), sin
 * importar mayúsculas. Con el mismo grupo, perfil y nombre, queda el orden en que llegaron. No cambia la lista que recibe.
 */
export function ordenPrincipales<T, C extends CamposCatalogo>(
  items: readonly T[],
  catalogo: readonly C[],
  claveDe: (item: T) => string,
  claveDelCatalogo: (p: C) => string,
): T[] {
  const enCatalogo = new Map<string, Posicion>();
  for (const p of catalogo) {
    const k = llave(claveDelCatalogo(p));
    if (!enCatalogo.has(k))
      enCatalogo.set(k, {
        grupo: grupoClasificacion(p.clasificacion),
        rango: rangoPerfil(p.perfil),
        // El nombre comercial: sin el código del fondo ni el prefijo FPV o FVP (nombres.ts)
        nombre: nombreSimple(p.nombre),
      });
  }
  // Fuera del catálogo: después de todos los grupos y sin nombre con qué ordenar (queda como llegó)
  const fuera: Posicion = { grupo: 5, rango: 0, nombre: '' };
  return items
    .map((item, j) => ({ item, j, k: enCatalogo.get(llave(claveDe(item))) ?? fuera }))
    .sort(
      (a, b) =>
        a.k.grupo - b.k.grupo ||
        a.k.rango - b.k.rango ||
        COMPARAR_NOMBRES.compare(a.k.nombre, b.k.nombre) ||
        a.j - b.j,
    )
    .map((x) => x.item);
}
