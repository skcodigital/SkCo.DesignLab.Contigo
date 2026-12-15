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

/** «Resultado» del detalle: el mismo texto del tag del historial */
function textoResultado(d: ReturnType<typeof decisionHistorial>): string {
  return etiquetaDecision(d).texto;
}

export function datosDetalle(r: RecomendacionRp, zona?: string): DatosDetalle {
  const { survey, categorization, selection } = r.respuestas;
  return {
    nombreCliente: nombreClienteDe(r).trim(),
    folio: r.folio,
    esBorrador: r.estado === 'Borrador',
    fechaCreacion: fechaHistorial(r.creada, zona),
    // El resultado se conoce cuando el asesor aprueba la recomendación: mientras está pendiente no se muestra
    resultado: r.estado === 'PendienteAprobacion' ? '' : textoResultado(decisionHistorial(r)),
    perfil: survey?.riskProfile ?? '',
    categoria: categorization?.category ?? '',
    mezcla: selection?.assignedMix || '-',
  };
}
