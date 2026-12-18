import { MUNICIPIOS_RP } from '../data/municipios';

/** «Ciudad, Departamento» para distinguir municipios con el mismo nombre en varios departamentos */
export const CIUDADES_RP: readonly string[] = MUNICIPIOS_RP.flatMap((d) =>
  d.ciudades.map((ciudad) => `${ciudad}, ${d.departamento}`),
).sort((a, b) => a.localeCompare(b, 'es'));

/** Sin tildes ni mayúsculas: «bogota» encuentra «Bogotá» */
export const normalizar = (valor: string): string =>
  valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const NORMALIZADAS = new Set(CIUDADES_RP.map(normalizar));

/** Válida solo si es un municipio de la lista (sin importar tildes ni mayúsculas) */
export const esCiudadValida = (valor: string): boolean => NORMALIZADAS.has(normalizar(valor ?? ''));

/** Coincidencia parcial para el autocompletar de «Ciudad» (desde 2 letras, máximo 10) */
export function filtrarCiudades(termino: string, limite = 10): string[] {
  const t = normalizar(termino);
  if (t.length < 2) return [];
  return CIUDADES_RP.filter((c) => normalizar(c).includes(t)).slice(0, limite);
}
