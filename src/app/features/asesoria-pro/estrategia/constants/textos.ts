// Textos del journey «Revisión de estrategia de inversión» (laboratorio de Lovable, 30 de noviembre de 2026). Todos son
// NUEVOS: requieren revisión de Cumplimiento antes de llegar a producción.

export type ParteId = 'situacion' | 'portafolio' | 'alternativas' | 'conversacion' | 'decision';

/** La pregunta de la composición del contrato elegido (paso Portafolio) */
export const PREGUNTA_PORTAFOLIO = '¿Cuál es la composición actual de su contrato?';

/** En Situación, primero: el contrato sobre el que va la estrategia (la pregunta del paso) */
export const PREGUNTA_CONTRATO = '¿Sobre qué contrato vamos a revisar la estrategia?';

/** En Situación, después de elegir el contrato: el motivo de la revisión */
export const PREGUNTA_MOTIVO = '¿Qué lo lleva a revisar su inversión?';

export interface Parte {
  id: ParteId;
  nombre: string;
  pregunta: string;
  /** Qué cubre la parte (descripción de la etapa en la definición del journey); la explica «Pregúntale a SAMI» */
  descripcion: string;
}

/**
 * Las partes, en el orden de la barra de pasos; se recorren en cualquier orden. «Situación» (motivo) homologa el paso 1
 * de «Acompañamiento al retirar». Situación también elige el contrato (uno solo, con las fichas del retiro); «Portafolio» muestra la composición de ese contrato.
 */
const TODAS_LAS_PARTES: readonly Parte[] = [
  {
    id: 'situacion',
    nombre: 'Situación',
    pregunta: PREGUNTA_CONTRATO,
    descripcion: 'El contrato de Multifund sobre el que va la estrategia y el motivo de la revisión.',
  },
  {
    id: 'portafolio',
    nombre: 'Composición y desempeño',
    pregunta: PREGUNTA_PORTAFOLIO,
    descripcion:
      'En qué está invertido el contrato, cómo le ha ido a cada portafolio en el periodo, con sus aportes y retiros, y el resumen de composición actual de portafolios para mostrarle al cliente.',
  },
  {
    id: 'alternativas',
    nombre: 'Armar estrategia',
    pregunta: '¿Cómo quiere gestionar su inversión?',
    descripcion:
      'La Estrategia Invested de Skandia o la autogestión, armada en el monitor de la estrategia, y los resultados de la nueva estrategia frente a la actual.',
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
    nombre: 'Cierre',
    pregunta: '¿Qué decidió el cliente?',
    descripcion:
      'Lo que decidió el cliente (también mantener su estrategia), el resumen para el cliente y la reunión de seguimiento.',
  },
];

/**
 * Partes ocultas mientras se define su contenido. «Conversación» (¿Qué llevar a la conversación?) se ocultó el
 * 15-dic-2026: para volver a mostrarla, quítala de esta lista.
 */
export const PARTES_OCULTAS: readonly ParteId[] = ['conversacion'];

export const PARTES_ESTRATEGIA: readonly Parte[] = TODAS_LAS_PARTES.filter((p) => !PARTES_OCULTAS.includes(p.id));

/** Cómo se muestra «Objetivo del cliente» en Situación */
export type EstadoObjetivoCliente = 'activo' | 'muy-pronto' | 'oculto';

/**
 * Interruptor de «Objetivo del cliente» en Situación. 17 de diciembre de 2026: decisión de producto, «Muy pronto» en la
 * primera versión (un aviso, sin crear objetivos). Con 'activo' vuelve el componente completo de 9a4a97e (crear el
 * objetivo con el cliente, su avance frente a la meta y su línea en el cierre y en el historial); con 'oculto' la
 * sección no aparece. Fuera de 'activo' nada lee ni muestra un objetivo guardado (`objetivoGuardado`).
 */
export const ESTADO_OBJETIVO_CLIENTE: EstadoObjetivoCliente = 'muy-pronto';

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
  /** El nombre completo, el que queda en el resumen («Autogestión · Gestión total») */
  label: string;
  /** El grupo donde se muestra en el Cierre y el nombre corto dentro de él («Gestión total») */
  grupo?: string;
  corto?: string;
  expectedOutcomes?: readonly string[];
  action?: AccionDecision;
}

/** La acción que lleva al proceso de Recomendación Profesional de Contigo (el journey no crea ni llena la recomendación) */
export const ACCION_RECOMENDACION_PROFESIONAL: AccionDecision = {
  actionType: 'recomendacion-profesional',
  targetSystem: 'contigo-recomendacion-profesional',
  label: 'Recomendación Profesional en Contigo',
};

/**
 * Decisiones del cierre: el camino que eligió el cliente (Invested o Autogestión, con su tipo de gestión) o mantener su
 * estrategia actual. Desde el 15-dic-2026 reemplazan las diez de la versión 1 (rebalanceo, posponer, etc.).
 */
export const DECISIONES: readonly OpcionDecision[] = [
  {
    code: 'invested',
    label: 'Estrategia Invested de Skandia',
    grupo: 'Invested',
    expectedOutcomes: ['cambio-portafolio'],
    action: ACCION_RECOMENDACION_PROFESIONAL,
  },
  {
    code: 'autogestion-parcial',
    label: 'Autogestión · Gestión parcial',
    grupo: 'Autogestión',
    corto: 'Gestión parcial',
    expectedOutcomes: ['cambio-portafolio'],
  },
  {
    code: 'autogestion-total',
    label: 'Autogestión · Gestión total',
    grupo: 'Autogestión',
    corto: 'Gestión total',
    expectedOutcomes: ['cambio-portafolio'],
  },
  {
    code: 'autogestion-aportes',
    label: 'Autogestión · Gestión de aportes futuros',
    grupo: 'Autogestión',
    corto: 'Gestión de aportes futuros',
    expectedOutcomes: ['cambio-aportes'],
  },
  {
    code: 'mantener-estrategia',
    label: 'Mantener su estrategia actual',
    grupo: 'Sin cambios',
    expectedOutcomes: ['sin-cambio-portafolio'],
  },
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
  // // Por ahora sin «En seguimiento» (17-dic-2026): al registrar el cierre queda Completado. Antes: «Cierre registrado. El journey queda en seguimiento hasta el {hasta} para observar
  // el resultado en la transaccionalidad.» y «Cerrado · en seguimiento»
  cierreSeguimiento: (_hasta: string) => 'Cierre registrado. El acompañamiento quedó completado.',
  estadoCerrado: 'Completado',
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
