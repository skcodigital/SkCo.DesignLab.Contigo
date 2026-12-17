import {
  formaDe,
  type Compartir,
  type FormaReunion,
  type ModoGrabacion,
} from '../utils/sesion-grabada';

/** «Grabar sesión»: los textos del laboratorio de Lovable (los revisa Cumplimiento) */

export const TEXTO_CONSENTIMIENTO =
  'Le informé al cliente y autorizó grabar esta sesión, transcribirla y resumirla con inteligencia artificial dentro de Skandia, conforme a la Ley 1581 de 2012. El audio no se guarda.';

export const TEXTO_AUTORIZACION = 'Grabando con autorización del cliente · Ley 1581 de 2012';

/**
 * Las tres formas de reunión. En las virtuales el navegador abre su ventana para compartir: la pestaña de Contigo no
 * aparece (no tiene el audio del cliente) y el audio no viene activo, por eso antes se dice qué elegir en ella.
 */
export const FORMAS_REUNION: readonly {
  forma: FormaReunion;
  modo: ModoGrabacion;
  compartir: Compartir | null;
  titulo: string;
  detalle: string;
}[] = [
  {
    forma: 'presencial',
    modo: 'presencial',
    compartir: null,
    titulo: 'Reunión presencial',
    detalle: 'Graba el micrófono de este computador. La transcripción no distingue quién habla.',
  },
  {
    forma: 'navegador',
    modo: 'virtual',
    compartir: 'pestana',
    titulo: 'Teams o Meet en el navegador',
    detalle: 'La reunión está abierta en otra pestaña de este navegador.',
  },
  {
    forma: 'app-teams',
    modo: 'virtual',
    compartir: 'pantalla',
    titulo: 'App de Teams',
    detalle: 'La reunión está en la aplicación de Teams, fuera del navegador.',
  },
];

/** Lo que el asesor hace en la ventana para compartir del navegador, según lo que comparte */
export const PASOS_COMPARTIR: Record<Compartir, { pasos: readonly string[]; nota: string }> = {
  pestana: {
    pasos: [
      'Elige la pestaña de Teams o Meet. La de Contigo no aparece: no tiene el audio del cliente.',
      'Deja activo «Compartir también el audio de la pestaña».',
      'Haz clic en «Compartir».',
    ],
    nota: 'Tu micrófono queda como «Asesor» y la pestaña como «Cliente». De la pestaña solo se graba el audio.',
  },
  pantalla: {
    pasos: [
      'Elige la pantalla completa.',
      'Activa «Compartir también el audio del sistema».',
      'Haz clic en «Compartir».',
    ],
    nota: 'Tu micrófono queda como «Asesor» y el audio del computador como «Cliente»: se graba todo lo que suene en él, también notificaciones. Funciona en Chrome o Edge con Windows; en Mac esa opción puede no aparecer: en ese caso graba como «Reunión presencial».',
  },
};

/** «… como reunión presencial» */
const EN_FRASE: Record<FormaReunion, string> = {
  presencial: 'reunión presencial',
  navegador: 'reunión de Teams o Meet en el navegador',
  'app-teams': 'reunión en la app de Teams',
};

const SUBTITULO: Record<FormaReunion, string> = {
  presencial: 'Reunión presencial',
  navegador: 'Reunión de Teams o Meet en el navegador',
  'app-teams': 'Reunión en la app de Teams',
};

export const TEXTOS_SESION = {
  grabar: 'Grabar sesión',
  seguir: 'Seguir grabando',
  grabando: 'Grabando',
  enPausa: 'En pausa',
  esperandoPermisos: 'Esperando permisos…',
  pausar: 'Pausar',
  reanudar: 'Reanudar',
  detener: 'Detener',
  verTranscripcion: 'Ver transcripción',
  terminando: 'Transcribiendo lo que falta…',
  grupo: 'Grabación de la sesión',
  cerrarAviso: 'Cerrar aviso',
  otraGrabando: 'Ya se está grabando otra sesión. Detén esa grabación antes de empezar esta.',
  // El diálogo
  tituloGrabar: 'Grabar la sesión',
  tituloSeguir: 'Seguir grabando la sesión',
  descripcion:
    'La conversación se transcribe en este computador: el audio no sale de él y no se guarda. Al terminar puedes pedir un resumen con IA.',
  comoEs: '¿Cómo es la reunión?',
  mismoModo: (f: FormaReunion) => `Sigues en la misma transcripción, como ${EN_FRASE[f]}.`,
  pasosTitulo: 'Al hacer clic en «Empezar a grabar», el navegador abre una ventana para compartir:',
  cancelar: 'Cancelar',
  empezar: 'Empezar a grabar',
  // El panel
  tituloPanel: 'Transcripción de la sesión',
  pestanaTranscripcion: 'Transcripción',
  pestanaResumen: 'Resumen con IA',
  automatica: 'Transcripción automática: puede tener errores.',
  copiar: 'Copiar',
  nadaTodavia: 'No hay nada transcrito todavía.',
  porPartes:
    'Todavía no hay nada transcrito. Lo que se diga aparece aquí por partes, más o menos cada medio minuto.',
  irAlFinal: 'Ir a lo último',
  introResumen:
    'El resumen lo hace la IA de Skandia con la transcripción: lo que se habló, lo que se decidió, lo que se dijo de la Recomendación Profesional, los próximos pasos y las alertas.',
  marcadores:
    'Antes de enviarla, el nombre, el documento y los contratos del cliente se cambian por marcadores, y se vuelven a poner al recibir el resumen. El audio no se envía.',
  resumiendo: 'Resumiendo con IA… puede tardar hasta un minuto.',
  desactualizado: 'Se transcribió más después de este resumen: actualízalo para que lo incluya.',
  resumir: 'Resumir con IA',
  actualizar: 'Actualizar resumen',
  copiarResumen: 'Copiar resumen',
  sinTexto: 'Cuando haya algo transcrito se podrá resumir.',
  pausaParaResumir: 'Pausa o detén la grabación para resumir.',
  esperaParaResumir: 'Espera a que termine la transcripción para resumir.',
  notaResumen:
    'Resumen hecho con IA a partir de una transcripción automática: revísalo antes de usarlo con el cliente.',
  pie: 'Grabada con autorización del cliente · Ley 1581 de 2012. El audio no se guardó. La transcripción vive solo en esta pestaña del navegador: se borra al cerrarla o recargarla.',
  borrar: 'Borrar transcripción',
  borrarTitulo: '¿Borrar la transcripción?',
  borrarTexto: 'Se borran la transcripción y el resumen de esta sesión. No se pueden recuperar.',
  borrarOk: 'Borrar',
  cerrarPanel: 'Cerrar la transcripción',
  copiada: 'Transcripción copiada',
  resumenCopiado: 'Resumen copiado',
  noCopio: 'No se pudo copiar. Selecciona el texto y cópialo a mano.',
} as const;

/** Lo que se avisa junto al control */
export const AVISOS_GRABACION = {
  'detenida-al-salir': {
    titulo: 'La grabación se detuvo al salir del journey',
    detalle: 'Lo que se transcribió se conserva: está en «Ver transcripción».',
  },
} as const;

/** «Reunión en la app de Teams · 03:07 grabados · en pausa» */
export function subtituloPanel(
  modo: ModoGrabacion | null,
  compartir: Compartir | null,
  ms: number,
  fase: string,
  tiempo: string,
): string {
  const forma = formaDe(modo, compartir);
  return [
    forma ? SUBTITULO[forma] : 'Sin grabar',
    ...(ms > 0 ? [`${tiempo} grabados`] : []),
    ...(fase === 'en-pausa' ? ['en pausa'] : []),
    ...(fase === 'grabando' || fase === 'pidiendo-permisos' ? ['grabando'] : []),
  ].join(' · ');
}
