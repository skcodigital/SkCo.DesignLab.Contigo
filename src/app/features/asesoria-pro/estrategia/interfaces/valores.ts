// Lo que el asesor deja en cada parte del journey. Las formas son las del laboratorio de Lovable; los tipos literales coinciden con los de logica/estrategia (propuesta, historico,
// objetivo).

/** El objetivo al que se asocia la revisión */
export interface ObjetivoRevision {
  /** Id del objetivo registrado o «nuevo-…» */
  id: string;
  origen: 'registrado' | 'nuevo';
  tipo: 'retiro' | 'vivienda' | 'educacion' | 'viaje' | 'emergencia' | 'otro' | null;
  nombre: string;
  /** Meta en pesos (null: sin meta) */
  meta: number | null;
  /** yyyy-mm-dd (null: sin fecha) */
  fecha: string | null;
}

export interface ValorCliente {
  confirmados: string[];
  notaCliente: string;
  /** Los contratos que van a la conversación (sin marcar todavía: los de la misión) */
  contratos?: string[];
  /** El objetivo al que se asocia la revisión (opcional) */
  objetivo?: ObjetivoRevision | null;
}

export interface ValorAlternativas {
  camino: 'invested' | 'autogestion' | null;
  /** Invested: la mezcla elegida */
  mezcla: string | null;
  /** Autogestión: el tipo de gestión */
  gestion: 'total' | 'parcial' | 'aportes' | null;
  /** Gestión parcial: el portafolio de hoy que se rebalancea */
  parcial: string | null;
  /** Autogestión: portafolios con sus porcentajes (id en mayúsculas) */
  propuesta: Record<string, number>;
  ventana: '1a' | '3a' | '5a';
  /** El nombre de cada portafolio o mezcla, para el resumen de cierre */
  nombres?: Record<string, string>;
}

export interface ValorConversacion {
  usadas: string[];
  notas: string;
}

export interface RpVinculada {
  id: string;
  folio: string | null;
  fecha: string | null;
  estado: string | null;
}

export interface ValorDecision {
  decision: string | null;
  pasos: string[];
  fechaSeguimiento: string;
  notas: string;
  rp: RpVinculada | null;
  /** Por dónde se hará el proceso de Recomendación Profesional: Portal Clientes o la de Contigo */
  procesoRp?: 'portal' | 'contigo' | null;
  /** Con qué datos se hizo el análisis: va al resumen de cierre */
  fuentes?: { saldosAl: string | null; cortes: { desde: string; hasta: string } | null } | null;
}
