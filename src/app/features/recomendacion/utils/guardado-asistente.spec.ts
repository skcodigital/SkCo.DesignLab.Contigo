import { TestBed } from '@angular/core/testing';
import { RESPUESTAS_EJEMPLO_PN } from '../data/encuesta.mock';
import { AsistenteStore } from '../state/asistente.store';
import { RecomendacionStore } from '../state/recomendacion.store';
import { guardarDistribucion, guardarPaso } from './guardado-asistente';

describe('guardado del asistente paso por paso', () => {
  let asistente: AsistenteStore;
  let recomendaciones: RecomendacionStore;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [AsistenteStore] });
    asistente = TestBed.inject(AsistenteStore);
    recomendaciones = TestBed.inject(RecomendacionStore);
    asistente.precargarDesdeContigo({
      cliente: null,
      asesor: { nombre: 'Asesora de Prueba', documento: '80000001', correo: 'a@ejemplo.com' },
    });
  });

  const continuar = () => {
    guardarPaso(asistente, recomendaciones, 'asesor');
    asistente.avanzar();
  };

  it('la identificación crea el borrador y cada paso guarda su parte; «Guardar y finalizar» lo cierra', () => {
    const antes = recomendaciones.historial('asesor').length;
    asistente.cambiarIdentificacion('clientDocType', 'C.C.');
    asistente.cambiarIdentificacion('clientDocNumber', '123');
    continuar();

    const id = asistente.recomendacionId();
    expect(id).not.toBeNull();
    expect(recomendaciones.historial('asesor').length).toBe(antes + 1);
    const creada = recomendaciones.detalle(id!)!;
    expect(creada.estado).toBe('Borrador');
    expect(creada.tipoCliente).toBe('PN');
    expect(creada.clienteSkandia).toBe(false);
    expect(creada.respuestas.identification?.clientDocNumber).toBe('123');

    Object.entries(RESPUESTAS_EJEMPLO_PN.Prudente).forEach(([p, r]) => asistente.responder(p, r));
    continuar();
    expect(recomendaciones.detalle(id!)!.respuestas.survey).toEqual({
      surveyAnswers: RESPUESTAS_EJEMPLO_PN.Prudente,
      riskProfile: 'Prudente',
    });

    asistente.elegirCategoria('Cliente inversionista');
    asistente.elegirRuta('Normal');
    continuar();
    expect(recomendaciones.detalle(id!)!.respuestas.categorization).toEqual({
      category: 'Cliente inversionista',
      route: 'Normal',
    });

    asistente.elegirPlazo('medio');
    asistente.elegirObjetivo('puntual');
    asistente.decidir('accepted');
    continuar();
    expect(recomendaciones.detalle(id!)!.respuestas.selection).toEqual({
      objective: 'puntual',
      term: 'medio',
      assignedMix: 'DISCRETA',
      pjOffer: null,
      clientDecision: 'accepted',
    });
    expect(asistente.paso()).toBe(4);

    guardarDistribucion(asistente, recomendaciones, 'asesor', false);
    const borrador = recomendaciones.detalle(id!)!;
    expect(borrador.estado).toBe('Borrador');
    expect(borrador.respuestas.distribution?.fvpSelection.length).toBe(8);
    expect(borrador.respuestas.distribution?.fvpSelection[0]).toEqual({
      id: 'SKMMK',
      name: 'Skandia Strategist Conservador',
      value: '40',
    });

    guardarDistribucion(asistente, recomendaciones, 'asesor', true);
    expect(recomendaciones.detalle(id!)!.estado).toBe('Finalizada');
  });

  it('volver a la identificación actualiza el mismo borrador (y su tipo de cliente)', () => {
    continuar();
    const id = asistente.recomendacionId()!;
    asistente.retroceder();
    asistente.cambiarIdentificacion('clientDocType', 'NIT');
    asistente.cambiarIdentificacion('clientFirstName', 'Empresa de Prueba');
    const antes = recomendaciones.registros().length;
    guardarPaso(asistente, recomendaciones, 'asesor');
    expect(recomendaciones.registros().length).toBe(antes);
    expect(recomendaciones.detalle(id)!.tipoCliente).toBe('PJ');
    expect(recomendaciones.detalle(id)!.respuestas.identification?.clientFirstName).toBe(
      'Empresa de Prueba',
    );
  });

  it('al editar un borrador se guarda sobre él', () => {
    const existente = recomendaciones.crear('cliente', 'PN', {});
    asistente.registrarBorrador(existente.id);
    const antes = recomendaciones.registros().length;
    asistente.cambiarIdentificacion('city', 'Cali, Valle del Cauca');
    guardarPaso(asistente, recomendaciones, 'cliente');
    expect(recomendaciones.registros().length).toBe(antes);
    expect(recomendaciones.detalle(existente.id)!.respuestas.identification?.city).toBe(
      'Cali, Valle del Cauca',
    );
  });
});
