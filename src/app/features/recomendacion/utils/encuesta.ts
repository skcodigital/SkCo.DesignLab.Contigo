import { ENCUESTA_PJ_RP, ENCUESTA_PN_RP } from '../data/encuesta.mock';
import type { PerfilRiesgo } from '../data/inversion';
import type { TipoEmpresa } from '../data/oferta-pj';

/** Pregunta como la pinta el paso de la encuesta (igual para PN y PJ) */
export interface PreguntaVista {
  id: string;
  texto: string;
  opciones: readonly { codigo: string; texto: string }[];
}

const PREGUNTAS_PN: readonly PreguntaVista[] = ENCUESTA_PN_RP.questions.map((q) => ({
  id: String(q.id),
  texto: q.text,
  opciones: q.answers.map((a) => ({ codigo: String(a.id), texto: a.text })),
}));

const PREGUNTAS_PJ: readonly PreguntaVista[] = ENCUESTA_PJ_RP.map((q) => ({
  id: q.id,
  texto: q.text,
  opciones: q.options.map((o) => ({ codigo: o.code, texto: o.label })),
}));

/** Las preguntas de la encuesta según el tipo de cliente */
export const preguntasEncuesta = (esPJ: boolean): readonly PreguntaVista[] =>
  esPJ ? PREGUNTAS_PJ : PREGUNTAS_PN;

/** Todas las preguntas respondidas */
export const encuestaCompleta = (
  preguntas: readonly PreguntaVista[],
  respuestas: Record<string, string>,
): boolean => preguntas.length > 0 && preguntas.every((p) => respuestas[p.id] != null);

/** El texto ya trae el número al inicio («4. ¿…?»): se quita porque el círculo de la tarjeta ya lo muestra */
export const textoSinNumero = (texto: string): string => texto.replace(/^\d+\.\s*/, '');

/** Letra A, B, C… de la opción según su posición */
export const letraOpcion = (indice: number): string => String.fromCharCode(65 + indice);

/**
 * PROPIO DEL LABORATORIO: en producción el perfil de Persona Natural lo calcula el servicio de perfilamiento al
 * guardar la encuesta. Aquí cada respuesta suma su posición (A = 1, B = 2, C = 3) y el total se lee con la misma
 * tabulación del texto legal: ≤ 10 Prudente, 11-15 Observador y ≥ 16 Arriesgado.
 */
export function perfilPersonaNatural(respuestas: Record<string, string>): PerfilRiesgo | null {
  if (!encuestaCompleta(PREGUNTAS_PN, respuestas)) return null;
  const total = PREGUNTAS_PN.reduce(
    (suma, p) => suma + p.opciones.findIndex((o) => o.codigo === respuestas[p.id]) + 1,
    0,
  );
  return total <= 10 ? 'Prudente' : total >= 16 ? 'Arriesgado' : 'Observador';
}

/** Puntaje local de Persona Jurídica (producción): solo suman las preguntas con puntaje */
export function puntajePersonaJuridica(respuestas: Record<string, string>): number {
  return ENCUESTA_PJ_RP.filter((q) => q.scored).reduce((total, q) => {
    const opcion = q.options.find((o) => o.code === respuestas[q.id]);
    return total + (opcion?.points ?? 0);
  }, 0);
}

/** Perfil de Persona Jurídica (producción): ≤ 5 Prudente, ≥ 11 Arriesgado, si no Observador */
export function perfilPersonaJuridica(respuestas: Record<string, string>): PerfilRiesgo | null {
  if (!encuestaCompleta(PREGUNTAS_PJ, respuestas)) return null;
  const total = puntajePersonaJuridica(respuestas);
  return total <= 5 ? 'Prudente' : total >= 11 ? 'Arriesgado' : 'Observador';
}

export const calcularPerfil = (
  esPJ: boolean,
  respuestas: Record<string, string>,
): PerfilRiesgo | null =>
  esPJ ? perfilPersonaJuridica(respuestas) : perfilPersonaNatural(respuestas);

/** La pregunta 1 de Persona Jurídica define el ciclo de la empresa (para la oferta) */
export function tipoEmpresa(respuestas: Record<string, string>): TipoEmpresa | '' {
  const r = respuestas['pj1'];
  if (r === 'A') return 'Empresa joven';
  if (r === 'B') return 'Empresa con trayectoria';
  if (r === 'C') return 'Empresa madura';
  return '';
}
