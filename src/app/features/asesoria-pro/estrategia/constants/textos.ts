// Textos del journey «Revisión de estrategia de inversión» (laboratorio de Lovable, 30 de noviembre de 2026). Todos son
// NUEVOS: requieren revisión de Cumplimiento antes de llegar a producción.

export type ParteId = 'cliente' | 'portafolio' | 'alternativas' | 'conversacion' | 'decision';

export interface Parte {
  id: ParteId;
  nombre: string;
  pregunta: string;
  /** Qué cubre la parte (descripción de la etapa en la definición del journey); la explica «Pregúntale a SAMI» */
  descripcion: string;
}

/** Las cinco partes, en el orden de la barra de pasos; se recorren en cualquier orden */
export const PARTES_ESTRATEGIA: readonly Parte[] = [
  {
    id: 'cliente',
    nombre: 'Cliente',
    pregunta: '¿Qué tiene y qué sabemos de sus necesidades?',
    descripcion:
      'La misión, el patrimonio en Skandia, el perfil por contrato, la última Recomendación Profesional y lo que hay que confirmar con el cliente.',
  },
  {
    id: 'portafolio',
    nombre: 'Portafolio',
    pregunta: '¿Cómo está invertido y qué merece revisión?',
    descripcion:
      'La composición por clase de activo, calidad, Colombia o exterior y moneda; las concentraciones; el desempeño; lo que falta para interpretarlo y el mercado que lo toca.',
  },
  {
    id: 'alternativas',
    nombre: 'Alternativas',
    pregunta: '¿Qué alternativas vale la pena analizar?',
    descripcion:
      'La Estrategia Invested de Skandia como referencia, el explorador de portafolios Skandia, el comparador con criterios homogéneos y el simulador de composición.',
  },
  {
    id: 'conversacion',
    nombre: 'Conversación',
    pregunta: '¿Qué llevar a la conversación?',
    descripcion:
      'Hallazgos, diferencias con la referencia, riesgos y restricciones, preguntas para validar y lo que hay que confirmar, cada uno con su fuente y su fecha.',
  },
  {
    id: 'decision',
    nombre: 'Decisión',
    pregunta: '¿Qué decidió el cliente?',
    descripcion:
      'Lo que decidió el cliente (también mantener su estrategia), la Recomendación Profesional si aplica y el seguimiento.',
  },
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
    'Prepara una conversación de inversión: cómo está invertido tu cliente, qué alternativas vale la pena analizar y qué decide',
  laboratorio: 'Laboratorio',
  porDefinir: 'Por definir',
  pasoActual: '(actual)',
  pasoCompleta: '(completa)',
  pasoPendiente: '(pendiente)',
  continuar: 'Continuar',
  atras: 'Atrás',
  verDetalle: 'Ver detalle',
  enCurso: (vistas: number) => `En curso · ${vistas} de 5 partes revisadas`,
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
