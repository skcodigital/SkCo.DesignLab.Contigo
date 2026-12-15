import { TestBed } from '@angular/core/testing';
import { decisionDe, nombreClienteDe, RecomendacionStore } from './recomendacion.store';

describe('RecomendacionStore', () => {
  let store: RecomendacionStore;
  beforeEach(() => (store = TestBed.inject(RecomendacionStore)));

  it('la ficha ve las del cliente; el menú, las de futuros clientes y también las de clientes existentes', () => {
    expect(store.historial('cliente').every((r) => r.clienteSkandia)).toBe(true);
    expect(store.historial('cliente').length).toBeGreaterThan(0);
    expect(store.historial('asesor').some((r) => !r.clienteSkandia)).toBe(true);
    expect(store.historial('asesor').some((r) => r.clienteSkandia)).toBe(true);
    expect(store.historial('asesor').some((r) => r.estado === 'PendienteAprobacion')).toBe(true);
    expect(store.documentosSkandia().has('111111111')).toBe(true);
  });

  it('crea un borrador, guarda sus pasos y lo finaliza', () => {
    const r = store.crear('asesor', 'PN', {});
    expect(store.detalle(r.id)?.estado).toBe('Borrador');
    store.guardar(r.id, { survey: { surveyAnswers: {}, riskProfile: 'Moderado' } });
    expect(store.detalle(r.id)?.respuestas.survey?.riskProfile).toBe('Moderado');
    store.finalizar(r.id);
    expect(store.detalle(r.id)?.estado).toBe('Finalizada');
    // Una finalizada ya no se edita ni se elimina
    store.guardar(r.id, { survey: null });
    expect(store.detalle(r.id)?.respuestas.survey).not.toBeNull();
    expect(store.eliminar(r.id)).toBe(false);
  });

  it('solo un borrador se elimina', () => {
    const borrador = store.historial('cliente').find((r) => r.estado === 'Borrador')!;
    expect(store.eliminar(borrador.id)).toBe(true);
    expect(store.detalle(borrador.id)).toBeNull();
  });

  it('decisión y nombre del cliente', () => {
    const r = store.historial('cliente').find((x) => x.estado === 'Finalizada')!;
    expect(decisionDe(r)).toBe('Aceptada');
    expect(nombreClienteDe(r)).toBe('Óscar Camilo Hernández Ramírez');
  });

  it('aprueba solo las pendientes de aprobación: quedan finalizadas', () => {
    const store = TestBed.inject(RecomendacionStore);
    const pendiente = store.historial('cliente').find((r) => r.estado === 'PendienteAprobacion')!;
    expect(store.aprobar(pendiente.id)).toBe(true);
    expect(store.detalle(pendiente.id)?.estado).toBe('Finalizada');
    expect(store.aprobar(pendiente.id)).toBe(false);
  });

  it('la operativa envía un borrador a un asesor: queda pendiente y el asesor lo aprueba', () => {
    const r = store.crear('cliente', 'PN', {});
    expect(store.enviarAAprobacion(r.id, 'Laura Gómez', 'Camila Torres Restrepo')).toBe(true);
    const enviada = store.detalle(r.id)!;
    expect(enviada.estado).toBe('PendienteAprobacion');
    expect(enviada.asesor).toBe('Laura Gómez');
    expect(enviada.asignadoA).toBe('Camila Torres Restrepo');
    // Ya no es borrador: no se vuelve a enviar
    expect(store.enviarAAprobacion(r.id, 'Laura Gómez', 'Otro')).toBe(false);
    expect(store.aprobar(r.id)).toBe(true);
  });

  it('el asesor guarda cambios de una pendiente sin aprobarla', () => {
    const pendiente = store.historial('cliente').find((r) => r.estado === 'PendienteAprobacion')!;
    expect(store.guardarCambiosPendiente(pendiente.id, { categorization: { category: 'Otra', route: 'Normal' } })).toBe(true);
    const r = store.detalle(pendiente.id)!;
    expect(r.estado).toBe('PendienteAprobacion');
    expect(r.respuestas.categorization?.category).toBe('Otra');
  });
});
