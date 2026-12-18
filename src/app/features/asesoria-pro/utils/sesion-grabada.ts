// «Grabar sesión» en los journeys (como en el laboratorio de Lovable), con una transcripción ficticia: el DesignLab no
// graba ni transcribe ni llama a ninguna IA. Lo que «se dice» sale de un guion por journey (data/guion-sesion.mock.ts),
// una parte cada SEGUNDOS_POR_PARTE de tiempo grabado, y el resumen se arma solo con lo que ya se transcribió (las
// marcas de cada línea del guion): nunca dice algo que no esté en la transcripción. Lógica pura, sin I/O.
import type { ResumenSesionCorreo } from './correo-cliente';

/** Quién habla: en una reunión virtual, tu micrófono es «Asesor» y la pestaña de Teams o Meet «Cliente» */
export type Hablante = 'Asesor' | 'Cliente' | 'Conversación';

/** Presencial graba el micrófono (no se sabe quién habla); virtual, el micrófono y lo que se comparte de la reunión */
export type ModoGrabacion = 'presencial' | 'virtual';

/**
 * En una reunión virtual, qué comparte el asesor en la ventana del navegador: la pestaña de Teams o Meet (reunión en el
 * navegador) o la pantalla completa con el audio del sistema (reunión en la app de Teams)
 */
export type Compartir = 'pestana' | 'pantalla';

/** Las tres formas de reunión que el asesor elige; por dentro son el modo y, en la virtual, qué se comparte */
export type FormaReunion = 'presencial' | 'navegador' | 'app-teams';

export function formaDe(
  modo: ModoGrabacion | null,
  compartir: Compartir | null,
): FormaReunion | null {
  if (modo === 'presencial') return 'presencial';
  if (modo === 'virtual') return compartir === 'pantalla' ? 'app-teams' : 'navegador';
  return null;
}

/** Dónde va una línea del guion en el resumen con IA */
export type MarcaResumen = 'hablado' | 'decidido' | 'rp' | 'proximo' | 'alerta';

/** Una línea del guion ficticio: quién la dice, el texto y, si va al resumen, en qué sección y con qué palabras */
export interface LineaGuion {
  hablante: 'Asesor' | 'Cliente';
  texto: string;
  resumen?: { en: MarcaResumen; texto: string };
}

/** Una parte transcrita: su minuto (segundos desde que empezó la grabación), quién habla y qué dijo */
export interface Segmento {
  /** La línea del guion de donde sale */
  linea: number;
  inicio: number;
  hablante: Hablante;
  texto: string;
}

/** El resumen con IA de la sesión (el mismo esquema del laboratorio de Lovable) */
export interface ResumenSesion extends ResumenSesionCorreo {
  alertas: readonly string[];
}

/** Cada cuánto aparece una parte en la transcripción ficticia (segundos grabados) */
export const SEGUNDOS_POR_PARTE = 5;

/** Las partes transcritas con `ms` grabados: las que ya terminaron; `conLaUltima` incluye la que se estaba diciendo */
export function segmentosHasta(
  guion: readonly LineaGuion[],
  ms: number,
  modo: ModoGrabacion,
  conLaUltima = false,
): Segmento[] {
  const partes = (conLaUltima ? Math.ceil : Math.floor)(
    Math.max(0, ms) / (SEGUNDOS_POR_PARTE * 1000),
  );
  return guion.slice(0, partes).map((l, i) => ({
    linea: i,
    inicio: i * SEGUNDOS_POR_PARTE,
    hablante: modo === 'virtual' ? l.hablante : 'Conversación',
    texto: l.texto,
  }));
}

/** El resumen de lo que se transcribió, solo con las marcas de esas líneas del guion */
export function resumenDe(
  guion: readonly LineaGuion[],
  segmentos: readonly Segmento[],
): ResumenSesion {
  const de = (en: MarcaResumen) =>
    segmentos.flatMap((s) => {
      const r = guion[s.linea]?.resumen;
      return r && r.en === en ? [r.texto] : [];
    });
  const rp = de('rp');
  return {
    hablado: de('hablado'),
    decidido: de('decidido'),
    recomendacionProfesional: rp.length ? rp.join(' ') : null,
    proximosPasos: de('proximo'),
    alertas: de('alerta'),
  };
}

/** «03:07» o «1:02:15» */
export function formatoTiempo(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${String(m).padStart(2, '0')}:${ss}`;
}

/** La transcripción para copiar: «[00:05] Asesor: …», una parte por línea */
export const textoDeTranscripcion = (segmentos: readonly Segmento[]): string =>
  segmentos.map((s) => `[${formatoTiempo(s.inicio)}] ${s.hablante}: ${s.texto}`).join('\n');

/** Las secciones del resumen, en su orden */
export const SECCIONES_RESUMEN: readonly { campo: keyof ResumenSesion; titulo: string }[] = [
  { campo: 'hablado', titulo: 'Lo que se habló' },
  { campo: 'decidido', titulo: 'Lo que se decidió' },
  { campo: 'recomendacionProfesional', titulo: 'Recomendación Profesional' },
  { campo: 'proximosPasos', titulo: 'Próximos pasos' },
  { campo: 'alertas', titulo: 'Alertas' },
];

/** Lo que dice una sección vacía */
export const SIN_CONTENIDO = 'No se mencionó en la sesión.';

/** El resumen para copiar: cada sección con su título y sus puntos («- …»); la Recomendación Profesional es un párrafo */
export function textoDelResumen(r: ResumenSesion): string {
  return SECCIONES_RESUMEN.map(({ campo, titulo }) => {
    const v = r[campo];
    const cuerpo =
      v === null
        ? SIN_CONTENIDO
        : typeof v === 'string'
          ? v
          : v.length
            ? v.map((x) => `- ${x}`).join('\n')
            : SIN_CONTENIDO;
    return `${titulo}\n${cuerpo}`;
  }).join('\n\n');
}
