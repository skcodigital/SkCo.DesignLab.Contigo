// La alerta por perfil al plantear la estrategia (validación con asesores de diciembre de 2026, lote 3): en qué banda de
// volatilidad cae una distribución (las bandas provisionales del Monitor, volatilidad.ts) frente al perfil del cliente
// que usa el journey para la Estrategia Invested (referencia-invested.ts: el de su última Recomendación Profesional o,
// sin ella, el perfil de riesgo real de los contratos marcados). Sin perfil, o con perfiles distintos, no hay una sola
// alerta: se dice. Sin dependencias de la interfaz.
import {
  perfilDeVolatilidad,
  type BandaPerfil,
  type PerfilRiesgo,
} from '../portafolios/volatilidad';
import type { ReferenciaInvested } from './referencia-invested';

const ORDEN: Record<PerfilRiesgo, number> = { conservador: 0, moderado: 1, agresivo: 2 };

export type LecturaPerfil =
  | { estado: 'sin-volatilidad' }
  | { estado: 'sin-perfil'; banda: BandaPerfil }
  | {
      estado: 'varios-perfiles';
      banda: BandaPerfil;
      perfiles: PerfilRiesgo[];
      /** Si la banda coincide con alguno de los perfiles */
      coincide: boolean;
    }
  | {
      estado: 'coincide' | 'no-coincide';
      banda: BandaPerfil;
      perfil: PerfilRiesgo;
      /** De dónde sale el perfil */
      fuente: 'recomendacion' | 'contratos';
      /** Si se mueve más o menos que su perfil (solo cuando no coincide) */
      direccion: 'mas' | 'menos' | null;
    };

export function lecturaPerfil(
  volatilidad: number | null | undefined,
  referencia: Pick<ReferenciaInvested, 'modo' | 'perfiles'> | null | undefined,
): LecturaPerfil {
  if (volatilidad == null || !Number.isFinite(volatilidad)) return { estado: 'sin-volatilidad' };
  const banda = perfilDeVolatilidad(volatilidad);
  const perfiles = [...new Set(referencia?.perfiles ?? [])];
  if (!perfiles.length) return { estado: 'sin-perfil', banda };
  if (perfiles.length > 1)
    return {
      estado: 'varios-perfiles',
      banda,
      perfiles,
      coincide: perfiles.includes(banda.perfil),
    };
  const perfil = perfiles[0]!;
  const coincide = perfil === banda.perfil;
  return {
    estado: coincide ? 'coincide' : 'no-coincide',
    banda,
    perfil,
    fuente: referencia?.modo === 'recomendacion' ? 'recomendacion' : 'contratos',
    direccion: coincide ? null : ORDEN[banda.perfil] > ORDEN[perfil] ? 'mas' : 'menos',
  };
}
