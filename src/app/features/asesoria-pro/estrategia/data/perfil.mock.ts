// Perfil de Óscar para el journey: el perfil registrado en cada contrato (los de pensión voluntaria lo tienen; la
// obligatoria y las cesantías no) y sus Recomendaciones Profesionales vigentes. Las de septiembre de 2026 y noviembre
// de 2025 son las de `recomendacion/data/recomendaciones.mock.ts`; la de hoy, finalizada, es la que se puede vincular
// al cerrar en Decisión una decisión que cambia la asignación. La última con detalle es la de septiembre (perfil
// Observador, mezcla Paciente), como en el prototipo de diseño. Las que quedan después de hoy no se ven.
import {
  DetalleRecomendacion,
  PerfilEstrategia,
  RecomendacionResumen,
} from '../interfaces/estrategia';
import { HOY_ESTRATEGIA } from './calendario';
import { CONTRATOS_ESTRATEGIA } from './contratos-estrategia.mock';

/** La Recomendación Profesional finalizada hoy (inventada para el journey) */
export const RECOMENDACION_DE_HOY: RecomendacionResumen = {
  id: 'rp-0005',
  folio: 'RP-2026-000515',
  fecha: HOY_ESTRATEGIA,
  estado: 'Finalizada',
  decisionCliente: 'Aceptada',
};

const SEPTIEMBRE: RecomendacionResumen = {
  id: 'rp-0001',
  folio: 'RP-2026-000412',
  fecha: '2026-09-09',
  estado: 'Finalizada',
  decisionCliente: 'Aceptada',
};

const NOVIEMBRE_2025: RecomendacionResumen = {
  id: 'rp-0002',
  folio: 'RP-2025-000188',
  fecha: '2025-11-20',
  estado: 'Radicada',
  decisionCliente: 'Rechazada',
};

const ULTIMA: DetalleRecomendacion = {
  ...SEPTIEMBRE,
  perfil: 'Observador',
  ruta: 'Normal',
  categoria: 'Cliente inversionista',
  mezclaAsignada: 'PACIENTE',
  objetivo: 'ahorro',
  plazo: 'medio',
};

export function perfilFicticio(): PerfilEstrategia {
  return {
    contratos: {
      estado: 'ok',
      datos: CONTRATOS_ESTRATEGIA.map((c) => ({
        numero: c.numero,
        producto: c.producto,
        plan: c.plan,
        perfil: c.perfil,
        objetivo: c.objetivo,
        horizonte: c.horizonte,
        tolerancia: c.tolerancia,
        mezcla: null,
        invested: c.producto === 'MFUND' ? false : null,
      })),
    },
    recomendaciones: { estado: 'ok', datos: [RECOMENDACION_DE_HOY, SEPTIEMBRE, NOVIEMBRE_2025] },
    ultima: { estado: 'ok', datos: ULTIMA },
  };
}
