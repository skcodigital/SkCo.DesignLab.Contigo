import type { ModoGrabacion } from '../utils/sesion-grabada';

/** «Grabar sesión»: los textos del laboratorio de Lovable (los revisa Cumplimiento) */

export const TEXTO_CONSENTIMIENTO =
  'Le informé al cliente y autorizó grabar esta sesión, transcribirla y resumirla con inteligencia artificial dentro de Skandia, conforme a la Ley 1581 de 2012. El audio no se guarda.';

export const TEXTO_AUTORIZACION = 'Grabando con autorización del cliente · Ley 1581 de 2012';

export const MODOS_GRABACION: readonly { modo: ModoGrabacion; titulo: string; detalle: string }[] =
  [
    {
      modo: 'presencial',
      titulo: 'Reunión presencial',
      detalle: 'Graba el micrófono de este computador. La transcripción no distingue quién habla.',
    },
    {
      modo: 'virtual',
      titulo: 'Reunión virtual',
      detalle:
        'Graba tu micrófono y el audio de la pestaña de Teams o Meet: tú quedas como «Asesor» y la pestaña como «Cliente». Al empezar, elige esa pestaña y activa «Compartir también el audio de la pestaña».',
    },
  ];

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
  mismoModo: (m: ModoGrabacion) =>
    `Sigues en la misma transcripción, como ${m === 'virtual' ? 'reunión virtual' : 'reunión presencial'}.`,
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
    'El resumen lo hace el Azure OpenAI de Skandia con la transcripción: lo que se habló, lo que se decidió, lo que se dijo de la Recomendación Profesional, los próximos pasos y las alertas.',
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

/** «Reunión virtual · 03:07 grabados · en pausa» */
export function subtituloPanel(
  modo: ModoGrabacion | null,
  ms: number,
  fase: string,
  tiempo: string,
): string {
  return [
    modo === 'virtual'
      ? 'Reunión virtual'
      : modo === 'presencial'
        ? 'Reunión presencial'
        : 'Sin grabar',
    ...(ms > 0 ? [`${tiempo} grabados`] : []),
    ...(fase === 'en-pausa' ? ['en pausa'] : []),
    ...(fase === 'grabando' || fase === 'pidiendo-permisos' ? ['grabando'] : []),
  ].join(' · ');
}
