// Recomendación profesional: el modelo del laboratorio. Las respuestas del asistente conservan la forma que arma el
// asistente de producción en cada paso (identificación, encuesta, categorización, selección y distribución) para que
// el historial, el detalle y el asistente hablen de lo mismo. Sin servicios: todo vive en RecomendacionStore.

export type TipoCliente = 'PN' | 'PJ';
export type RutaRecomendacion = 'Normal' | 'FastTrack';
/** Decisión del cliente tal como la maneja el asistente */
export type DecisionAsistente = 'accepted' | 'rejected';
/** Decisión del cliente tal como la muestra el historial */
export type DecisionCliente = 'Aceptada' | 'NoAceptada';
/** Ámbito de la vinculación (Persona Jurídica siempre es 'both') */
export type AlcanceVinculacion = 'both' | 'fvp' | 'fic';
export type EstadoRecomendacion = 'Borrador' | 'Finalizada' | 'PendienteAprobacion' | 'Radicada';

/** De dónde se ve el módulo: la pestaña de la ficha (el cliente) o la página del menú (las del asesor sin ficha) */
export type VistaRecomendacion = 'cliente' | 'asesor';

/** Paso 1 · Identificación */
export interface IdentificacionRp {
  advisorName: string;
  advisorDocNumber: string;
  advisorQuality: string;
  advisorLinkType: string;
  advisorAmvCertification: string;
  advisoryCondition: string;
  clientDocType: string;
  clientDocNumber: string;
  clientFirstName: string;
  clientLastName: string;
  city: string;
  fillDate: string;
  fpEmail: string;
  clientEmail: string;
  /** Correo de la operativa que llenó la recomendación (también recibe la evidencia) */
  operativeEmail?: string;
}

/** Paso 2 · Encuesta de perfil de riesgo */
export interface EncuestaRp {
  surveyAnswers: Record<string, string>;
  riskProfile: string | null;
}

/** Paso 3 · Categorización */
export interface CategorizacionRp {
  category: string;
  route: RutaRecomendacion;
}

/** Paso 4 · Recomendación (selección) */
export interface SeleccionRp {
  objective: string;
  term: string;
  assignedMix: string;
  pjOffer: string | null;
  clientDecision: DecisionAsistente;
}

/** Fila de un producto fuera de catálogo */
export interface FilaFondoRp {
  fundName: string;
  percentage: string;
  classification: string;
}

/** Paso 5 · Distribución */
export interface DistribucionRp {
  fvpSelection: { id: string; name: string; value: string }[];
  ficSelection: { id: string; name: string; value: boolean }[];
  otherProducts: FilaFondoRp[];
  linkageScope: AlcanceVinculacion;
  otherFicProducts: FilaFondoRp[];
  specificNames: Record<string, string>;
  integralAnalysis: Record<string, string>;
  integralJustification: string;
  requirementChecks: Record<string, boolean>;
}

/** Lo que el asistente deja guardado, paso por paso (un paso sin hacer queda en null) */
export interface RespuestasRp {
  identification: IdentificacionRp | null;
  survey: EncuestaRp | null;
  categorization: CategorizacionRp | null;
  selection: SeleccionRp | null;
  distribution: DistribucionRp | null;
}

/** Una recomendación profesional del laboratorio */
export interface RecomendacionRp {
  id: string;
  folio: string;
  /** yyyy-mm-ddTHH:mm:ss */
  creada: string;
  /** La última vez que se guardó cualquier paso (lo que muestra el historial) */
  modificada: string;
  estado: EstadoRecomendacion;
  /** Nombre de quien la hizo (el asesor, o la operativa que la envió a aprobación) */
  asesor: string;
  /** Asesor de la agencia al que la operativa la asignó para revisar y aprobar */
  asignadoA?: string;
  /** Cliente de Skandia (desde la ficha) o futuro cliente (desde la página del menú) */
  clienteSkandia: boolean;
  tipoCliente: TipoCliente;
  respuestas: RespuestasRp;
}

/**
 * Cómo se abre el asistente: nueva, precargada desde otra (crea una nueva), editando un borrador o en solo lectura
 * («Ver» del historial)
 */
export type AperturaAsistente =
  | { tipo: 'nueva' }
  | { tipo: 'precargada'; desdeId: string }
  | { tipo: 'editar'; id: string }
  | { tipo: 'ver'; id: string };
