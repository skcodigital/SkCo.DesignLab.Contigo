// Textos del journey «Revisión de estrategia de inversión» (laboratorio de Lovable, 30 de noviembre de 2026). Todos son
// NUEVOS: requieren revisión de Cumplimiento antes de llegar a producción.

export type ParteId = 'situacion' | 'portafolio' | 'alternativas' | 'conversacion' | 'decision';

/** La pregunta de la composición del contrato elegido (paso Portafolio) */
export const PREGUNTA_PORTAFOLIO = '¿Cuál es la composición actual de su contrato?';

/** En Situación, primero: el contrato sobre el que va la estrategia (la pregunta del paso) */
export const PREGUNTA_CONTRATO = '¿Sobre qué contrato vamos a armar la estrategia?';

/** En Situación, después de elegir el contrato: el motivo de la revisión */
export const PREGUNTA_MOTIVO = '¿Qué lo lleva a revisar su inversión?';

export interface Parte {
  id: ParteId;
  nombre: string;
  pregunta: string;
}

/**
 * Las partes, en el orden de la barra de pasos; se recorren en cualquier orden. «Situación» (motivo) homologa el paso 1
 * de «Acompañamiento al retirar». Situación también elige el contrato (uno solo, con las fichas del retiro); «Portafolio» muestra la composición de ese contrato.
 */
export const PARTES_ESTRATEGIA: readonly Parte[] = [
  { id: 'situacion', nombre: 'Situación', pregunta: PREGUNTA_CONTRATO },
  { id: 'portafolio', nombre: 'Composición y desempeño', pregunta: PREGUNTA_PORTAFOLIO },
  {
    id: 'alternativas',
    nombre: 'Armar estrategia',
    pregunta: '¿Cómo quiere gestionar su inversión?',
  },
  { id: 'conversacion', nombre: 'Conversación', pregunta: '¿Qué llevar a la conversación?' },
  { id: 'decision', nombre: 'Decisión', pregunta: '¿Qué decidió el cliente?' },
];

/** El motivo de la misión, como lo traería el motor transversal de misiones */
export const MOTIVOS_MISION = [
  { id: 'revision-periodica', label: 'Revisión periódica de la estrategia' },
  { id: 'concentracion', label: 'Posible concentración del portafolio' },
  { id: 'rendimientos', label: 'Rendimientos o expectativas no cumplidas' },
  { id: 'cambio-objetivos', label: 'Cambio de objetivos o de horizonte' },
  { id: 'solicitud-cliente', label: 'El cliente pidió revisar su inversión' },
] as const;
export type MotivoMision = (typeof MOTIVOS_MISION)[number]['id'];

/** Días de vigencia de una misión de prueba */
export const VIGENCIA_MISION_DIAS = 30;
/** Días de observación del resultado después del cierre */
export const DIAS_OBSERVACION = 90;

/** La acción que abre una decisión en otro sistema (en el DesignLab solo se registra) */
export interface AccionDecision {
  actionType: string;
  targetSystem: string;
  label: string;
}

/** Una decisión del cierre */
export interface OpcionDecision {
  code: string;
  label: string;
  expectedOutcomes?: readonly string[];
  action?: AccionDecision;
}

/** La acción que lleva al proceso de Recomendación Profesional de Contigo (el journey no crea ni llena la recomendación) */
export const ACCION_RECOMENDACION_PROFESIONAL: AccionDecision = {
  actionType: 'recomendacion-profesional',
  targetSystem: 'contigo-recomendacion-profesional',
  label: 'Recomendación Profesional en Contigo',
};

/** Decisiones del cierre (ClosingOptions de la versión 1) */
export const DECISIONES: readonly OpcionDecision[] = [
  {
    code: 'mantener-estrategia',
    label: 'Mantener su estrategia actual',
    expectedOutcomes: ['sin-cambio-portafolio'],
  },
  {
    code: 'actualizar-perfil',
    label: 'Actualizar su perfil u objetivos',
    expectedOutcomes: ['perfil-actualizado'],
    action: {
      actionType: 'actualizar-perfil',
      targetSystem: 'contigo-perfilamiento',
      label: 'Actualizar el perfil en Contigo',
    },
  },
  { code: 'evaluar-invested', label: 'Evaluar una Estrategia Invested de Skandia' },
  { code: 'evaluar-alternativa', label: 'Evaluar otra alternativa elegible' },
  {
    code: 'considerar-rebalanceo',
    label: 'Considerar un rebalanceo o cambio de asignación',
    expectedOutcomes: ['cambio-portafolio'],
    action: ACCION_RECOMENDACION_PROFESIONAL,
  },
  {
    code: 'formalizar-recomendacion',
    label: 'Formalizar una Recomendación Profesional',
    expectedOutcomes: ['cambio-portafolio'],
    action: ACCION_RECOMENDACION_PROFESIONAL,
  },
  {
    code: 'iniciar-solicitud',
    label: 'Iniciar una solicitud autorizada',
    action: {
      actionType: 'solicitud-autorizada',
      targetSystem: 'contigo',
      label: 'Solicitud en Contigo',
    },
  },
  { code: 'posponer', label: 'Posponer la decisión' },
  { code: 'sin-cambios', label: 'Cerrar sin cambios', expectedOutcomes: ['sin-cambio-portafolio'] },
  { code: 'no-procede', label: 'Cerrar por información insuficiente o misión no procedente' },
];

/** Próximos pasos del cierre */
export const PROXIMOS_PASOS = [
  { code: 'enviar-resumen', label: 'Enviar el resumen al cliente' },
  { code: 'confirmar-informacion', label: 'Confirmar la información pendiente con el cliente' },
  { code: 'programar-seguimiento', label: 'Programar un seguimiento' },
] as const;

export const TEXTOS_ESTRATEGIA = {
  titulo: 'Revisión de estrategia de inversión',
  intro:
    'Acompaña a tu cliente a crear su estrategia de inversión en Multifund',
  laboratorio: 'Laboratorio',
  porDefinir: 'Por definir',
  pasoActual: '(actual)',
  pasoCompleta: '(completa)',
  pasoPendiente: '(pendiente)',
  continuar: 'Continuar',
  atras: 'Atrás',
  verDetalle: 'Ver detalle',
  enCurso: (vistas: number) => `En curso · ${vistas} de ${PARTES_ESTRATEGIA.length} partes revisadas`,
  cierreSeguimiento: (hasta: string) =>
    `Cierre registrado. El journey queda en seguimiento hasta el ${hasta} para observar el resultado en la transaccionalidad.`,
  estadoCerrado: 'Cerrado · en seguimiento',
  /** Encuesta de experiencia de la conversación cerrada (aviso del cierre e Historial) */
  calificar: 'Calificar experiencia',
  misionTitulo: 'Misión de prueba',
  misionTexto: (journey: string) =>
    `${journey} empieza cuando llega una misión. Mientras el motor de misiones no las emita, crea una de prueba con su motivo. Queda en este navegador, vigente ${VIGENCIA_MISION_DIAS} días, y abarca todos los contratos del cliente.`,
  cancelar: 'Cancelar',
  crearYAbrir: 'Crear y abrir',
  alcance:
    'Preparación y registro de la conversación; no es una recomendación personalizada ni una orden. Los movimientos se verifican en Contigo.',
} as const;
