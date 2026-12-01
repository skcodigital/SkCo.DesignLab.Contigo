import type { RecomendacionRp } from '../interfaces/recomendacion';
import { nombreClienteDe } from '../state/recomendacion.store';
import { decisionHistorial, etiquetaDecision, fechaHistorial } from './detalle-historial';

/** Los datos del detalle de una recomendación (lo que pinta el bloque «Detalles») */
export interface DatosDetalle {
  /** Solo se muestra desde el menú (en la ficha el nombre ya se ve fuera del módulo) */
  nombreCliente: string;
  folio: string;
  esBorrador: boolean;
  fechaCreacion: string;
  resultado: string;
  perfil: string;
  categoria: string;
  mezcla: string;
}

export function datosDetalle(r: RecomendacionRp, zona?: string): DatosDetalle {
  const { survey, categorization, selection } = r.respuestas;
  return {
    nombreCliente: nombreClienteDe(r).trim(),
    folio: r.folio,
    esBorrador: r.estado === 'Borrador',
    fechaCreacion: fechaHistorial(r.creada, zona),
    resultado: etiquetaDecision(decisionHistorial(r)).texto,
    perfil: survey?.riskProfile ?? '',
    categoria: categorization?.category ?? '',
    mezcla: selection?.assignedMix || '-',
  };
}
