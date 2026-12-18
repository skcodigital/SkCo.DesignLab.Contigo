import { FIC_CAT, FIC_RECOMENDADOS, FONDOS_FIC, FONDOS_FVP } from '../data/fondos';
import type { FilaFondo } from '../data/fondos';
import { COMPOSICION_MEZCLAS, REGLAS_MEZCLA } from '../data/inversion';
import type { MezclaId, ObjetivoInversion, PerfilRiesgo, PlazoInversion } from '../data/inversion';
import { OFERTAS_PJ } from '../data/oferta-pj';
import type { OfertaPj, TipoEmpresa } from '../data/oferta-pj';
import type { RutaRecomendacion } from '../interfaces/recomendacion';

/** Persona Jurídica se identifica por NIT: solo contrata productos de Fiduciaria (el FVP es solo para PN) */
export const esPersonaJuridica = (tipoDocumento: string): boolean => tipoDocumento === 'NIT';

/** Fast Track: ruta exclusiva de productos simples masivos, sin el paso de recomendación profesional */
export const esFastTrack = (ruta: RutaRecomendacion | ''): boolean => ruta === 'FastTrack';

/** Mezcla Skandia Invested que corresponde al perfil, el plazo y el objetivo */
export function mezclaAsignada(
  perfil: PerfilRiesgo | null,
  plazo: PlazoInversion | '',
  objetivo: ObjetivoInversion | '',
): MezclaId | null {
  if (!perfil || !plazo || !objetivo) return null;
  return (
    REGLAS_MEZCLA.find((r) => r.perfil === perfil && r.plazo === plazo && r.objetivo === objetivo)
      ?.mezcla ?? null
  );
}

/** Composición de la mezcla: consolida portafolios repetidos, ignora pesos 0 y ordena de mayor a menor */
export function composicionMezcla(mezcla: MezclaId | null): [string, number][] {
  if (!mezcla) return [];
  const acumulado: Record<string, number> = {};
  COMPOSICION_MEZCLAS[mezcla].forEach(
    ([nombre, peso]) => (acumulado[nombre] = (acumulado[nombre] ?? 0) + peso),
  );
  return Object.entries(acumulado)
    .filter(([, peso]) => peso > 0)
    .sort((a, b) => b[1] - a[1]);
}

/** Oferta de Fiduciaria para Persona Jurídica según el ciclo de la empresa y el perfil */
export function ofertaPj(tipo: TipoEmpresa | '', perfil: PerfilRiesgo | null): OfertaPj | null {
  if (!tipo || !perfil) return null;
  return OFERTAS_PJ[`${tipo}|${perfil}`] ?? null;
}

/** Portafolios del FVP que se ofrecen según el tipo de cliente y la ruta */
export function filasFvp(esPJ: boolean, fastTrack: boolean): readonly FilaFondo[] {
  if (esPJ) return [];
  return fastTrack ? FONDOS_FVP.filter((f) => f[0] === 'Simple masivo') : FONDOS_FVP;
}

/** Productos de Fiduciaria que se ofrecen según la ruta (para PN y PJ) */
export const filasFic = (fastTrack: boolean): readonly FilaFondo[] =>
  fastTrack ? FONDOS_FIC.filter((f) => f[0] === 'Simple masivo') : FONDOS_FIC;

/** Productos de Fiduciaria recomendados a Persona Jurídica (principal + complementaria + siempre disponible) */
export const nombresFicPj = (oferta: OfertaPj | null): Set<string> =>
  new Set([
    ...(oferta?.principal ?? []),
    ...(oferta?.complementaria ?? []),
    ...(oferta?.siempreDisponible ?? []),
  ]);

/**
 * Productos de Fiduciaria del paso de distribución. Si el cliente aceptó la recomendación, solo los recomendados
 * para su perfil (PN) o su oferta (PJ), más el FIC Cerrado Skandia CAT al final; si no, todo el universo de la ruta.
 */
export function ficDisponibles(
  bloqueada: boolean,
  esPJ: boolean,
  perfil: string | null,
  oferta: OfertaPj | null,
  fastTrack: boolean,
): readonly FilaFondo[] {
  if (!bloqueada) return filasFic(fastTrack);
  const recomendados = esPJ
    ? nombresFicPj(oferta)
    : new Set<string>((perfil && FIC_RECOMENDADOS[perfil]) || []);
  recomendados.delete(FIC_CAT);
  const filas = FONDOS_FIC.filter((f) => recomendados.has(f[1]));
  const cat = FONDOS_FIC.find((f) => f[1] === FIC_CAT);
  return cat ? [...filas, cat] : filas;
}
