import type {
  DecisionAsistente,
  RespuestasRp,
  TipoCliente,
  VistaRecomendacion,
} from '../interfaces/recomendacion';
import type { AsistenteStore } from '../state/asistente.store';
import type { RecomendacionStore } from '../state/recomendacion.store';
import { armarDistribucion } from './respuestas-asistente';

const tipoCliente = (asistente: AsistenteStore): TipoCliente => (asistente.esPJ() ? 'PJ' : 'PN');

/**
 * El borrador sobre el que se guarda. Lo crea la identificación; si se llegó a otro paso desde el riel sin pasar
 * por «Continuar» (en producción eso termina en el error del servicio), aquí se crea en ese momento.
 */
function borrador(
  asistente: AsistenteStore,
  recomendaciones: RecomendacionStore,
  vista: VistaRecomendacion,
): string {
  const id = asistente.recomendacionId();
  if (id) return id;
  const nueva = recomendaciones.crear(vista, tipoCliente(asistente), {
    identification: { ...asistente.identificacion() },
  });
  asistente.registrarBorrador(nueva.id);
  return nueva.id;
}

/**
 * Guarda el paso que se deja al dar «Continuar», como producción (cada paso tiene su guardado): la identificación
 * crea el borrador la primera vez y luego lo actualiza; los demás guardan su parte de las respuestas.
 */
export function guardarPaso(
  asistente: AsistenteStore,
  recomendaciones: RecomendacionStore,
  vista: VistaRecomendacion,
): void {
  const paso = asistente.paso();
  if (paso === 0 && !asistente.recomendacionId()) {
    borrador(asistente, recomendaciones, vista);
    return;
  }
  const id = borrador(asistente, recomendaciones, vista);
  switch (paso) {
    case 0:
      recomendaciones.guardar(
        id,
        { identification: { ...asistente.identificacion() } },
        tipoCliente(asistente),
      );
      return;
    case 1:
      recomendaciones.guardar(id, {
        survey: { surveyAnswers: { ...asistente.respuestas() }, riskProfile: asistente.perfil() },
      });
      return;
    case 2:
      recomendaciones.guardar(id, {
        categorization: { category: asistente.categoria(), route: asistente.ruta() || 'Normal' },
      });
      return;
    case 3:
      recomendaciones.guardar(id, {
        selection: {
          objective: asistente.objetivo(),
          term: asistente.plazo(),
          assignedMix: asistente.mezcla() ?? '',
          pjOffer: asistente.oferta()?.texto ?? null,
          clientDecision: asistente.decision() as DecisionAsistente,
        },
      });
      return;
  }
}

/** «Guardar» (queda en borrador) y «Guardar y finalizar» del último paso */
export function guardarDistribucion(
  asistente: AsistenteStore,
  recomendaciones: RecomendacionStore,
  vista: VistaRecomendacion,
  finalizar: boolean,
): void {
  const id = borrador(asistente, recomendaciones, vista);
  recomendaciones.guardar(id, {
    distribution: armarDistribucion({
      fvp: asistente.fvp(),
      fic: asistente.fic(),
      otros: asistente.otros(),
      alcance: asistente.alcance(),
      otrosFic: asistente.otrosFic(),
      nombresEspecificos: asistente.nombresEspecificos(),
      analisisIntegral: asistente.analisisIntegral(),
      justificacion: asistente.justificacion(),
      requisitos: asistente.requisitos(),
    }),
  });
  if (finalizar) recomendaciones.finalizar(id);
}

/** Todas las respuestas del asistente, para guardar los cambios hechos al revisar una pendiente de aprobación */
export function respuestasDelAsistente(asistente: AsistenteStore): RespuestasRp {
  return {
    identification: { ...asistente.identificacion() },
    survey: { surveyAnswers: { ...asistente.respuestas() }, riskProfile: asistente.perfil() },
    categorization: { category: asistente.categoria(), route: asistente.ruta() || 'Normal' },
    selection: {
      objective: asistente.objetivo(),
      term: asistente.plazo(),
      assignedMix: asistente.mezcla() ?? '',
      pjOffer: asistente.oferta()?.texto ?? null,
      clientDecision: asistente.decision() as DecisionAsistente,
    },
    distribution: armarDistribucion({
      fvp: asistente.fvp(),
      fic: asistente.fic(),
      otros: asistente.otros(),
      alcance: asistente.alcance(),
      otrosFic: asistente.otrosFic(),
      nombresEspecificos: asistente.nombresEspecificos(),
      analisisIntegral: asistente.analisisIntegral(),
      justificacion: asistente.justificacion(),
      requisitos: asistente.requisitos(),
    }),
  } as RespuestasRp;
}
