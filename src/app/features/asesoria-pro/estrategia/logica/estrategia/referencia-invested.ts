// La Estrategia Invested de Skandia que sirve de referencia en la conversación (decisión del 30 de noviembre de 2026):
// la mezcla de la última Recomendación Profesional del asesor con el cliente, con su fecha; si no hay, las dos mezclas
// que Monitor asocia al perfil registrado del cliente, sin preseleccionar ninguna. No hay una regla oficial perfil →
// mezcla: la tabla de Monitor (CAUTA y DISCRETA → conservador, PACIENTE y DINÁMICA → moderado, DECIDIDA y AUDAZ →
// agresivo) queda pendiente de validar con Inversiones. Es una referencia, no una recomendación personalizada.
import type { DetalleRecomendacion, PerfilContrato } from '../../interfaces/estrategia';

export type PerfilNormalizado = 'conservador' | 'moderado' | 'agresivo';

export const NOMBRE_PERFIL: Record<PerfilNormalizado, string> = {
  conservador: 'Conservador',
  moderado: 'Moderado',
  agresivo: 'Agresivo',
};

/** La tabla de Monitor: pendiente de validar con Inversiones */
export const MEZCLAS_POR_PERFIL: Record<PerfilNormalizado, readonly string[]> = {
  conservador: ['CAUTA', 'DISCRETA'],
  moderado: ['PACIENTE', 'DINAMICA'],
  agresivo: ['DECIDIDA', 'AUDAZ'],
};

const sinTildes = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

/** Los perfiles se escriben distinto en cada fuente («MODERADO», «Moderada», «Arriesgado», «Prudente»…) */
export function perfilNormalizado(texto: string | null | undefined): PerfilNormalizado | null {
  if (!texto) return null;
  const t = sinTildes(texto);
  if (/CONSERVADOR|PRUDENTE|CAUTA|DISCRETA/.test(t)) return 'conservador';
  if (/MODERAD|OBSERVADOR|PACIENTE|DINAMICA/.test(t)) return 'moderado';
  if (/AGRESIV|ARRIESGAD|MAYOR RIESGO|DECIDIDA|AUDAZ/.test(t)) return 'agresivo';
  return null;
}

/** La palabra de la tabla de Monitor que aparece en el nombre de una mezcla («Invested Paciente» → «PACIENTE») */
export function claveDeMezcla(nombre: string): string | null {
  const t = sinTildes(nombre);
  for (const claves of Object.values(MEZCLAS_POR_PERFIL))
    for (const c of claves) if (new RegExp(`\\b${c}\\b`).test(t)) return c;
  return null;
}

export interface MezclaConocida {
  id: string;
  nombre: string;
}

export type ModoReferencia = 'recomendacion' | 'perfil' | 'varios-perfiles' | 'sin-perfil';

export interface ReferenciaInvested {
  modo: ModoReferencia;
  /** Ids de las mezclas de referencia (vacío sin perfil: el asesor las ve todas en el explorador) */
  mezclas: string[];
  /** La mezcla que va preseleccionada (solo con una Recomendación Profesional) */
  preseleccionada: string | null;
  perfiles: PerfilNormalizado[];
  /** De la Recomendación Profesional */
  fecha: string | null;
  folio: string | null;
  /** Por qué es esta referencia, en una línea para el asesor */
  porque: string;
}

const mezclasDe = (mezclas: readonly MezclaConocida[], claves: readonly string[]) =>
  mezclas.filter((m) => {
    const c = claveDeMezcla(m.nombre);
    return !!c && claves.includes(c);
  });

export function referenciaInvested(input: {
  ultima: DetalleRecomendacion | null;
  contratos: readonly PerfilContrato[];
  mezclas: readonly MezclaConocida[];
}): ReferenciaInvested {
  const { ultima, contratos, mezclas } = input;
  if (ultima?.mezclaAsignada) {
    const asignada = ultima.mezclaAsignada;
    const clave = claveDeMezcla(asignada);
    const m =
      mezclas.find((x) => x.id === asignada.trim()) ??
      (clave ? mezclas.find((x) => claveDeMezcla(x.nombre) === clave) : undefined);
    if (m) {
      const perfil = perfilNormalizado(ultima.perfil) ?? perfilNormalizado(m.nombre);
      return {
        modo: 'recomendacion',
        mezclas: [m.id],
        preseleccionada: m.id,
        perfiles: perfil ? [perfil] : [],
        fecha: ultima.fecha,
        folio: ultima.folio,
        porque: 'La mezcla de su última Recomendación Profesional.',
      };
    }
  }
  const perfiles = [
    ...new Set(
      contratos.map((c) => perfilNormalizado(c.perfil)).filter((p): p is PerfilNormalizado => !!p),
    ),
  ];
  if (!perfiles.length)
    return {
      modo: 'sin-perfil',
      mezclas: [],
      preseleccionada: null,
      perfiles: [],
      fecha: null,
      folio: null,
      porque: 'Contigo no trae un perfil registrado: las mezclas están todas en el explorador.',
    };
  const ids = mezclasDe(
    mezclas,
    perfiles.flatMap((p) => MEZCLAS_POR_PERFIL[p]),
  ).map((m) => m.id);
  return {
    modo: perfiles.length > 1 ? 'varios-perfiles' : 'perfil',
    mezclas: ids,
    preseleccionada: null,
    perfiles,
    fecha: null,
    folio: null,
    porque:
      perfiles.length > 1
        ? `Sus contratos tienen perfiles distintos (${perfiles.map((p) => NOMBRE_PERFIL[p].toLowerCase()).join(' y ')}): se muestran las mezclas de cada uno.`
        : `Las mezclas que Monitor asocia al perfil ${NOMBRE_PERFIL[perfiles[0]!].toLowerCase()}. La correspondencia está pendiente de validar con Inversiones.`,
  };
}
