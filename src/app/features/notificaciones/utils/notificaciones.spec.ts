import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ASESOR_RP, RECOMENDACIONES_MOCK } from '@features/recomendacion/data/recomendaciones.mock';
import type { RecomendacionRp } from '@features/recomendacion/interfaces/recomendacion';
import { RecomendacionStore } from '@features/recomendacion/state/recomendacion.store';
import { NotificacionesStore } from '../state/notificaciones.store';
import { alertasRecomendacion, fechaNotificacion, filtrarNotificaciones } from './notificaciones';

const pendiente = RECOMENDACIONES_MOCK.find((r) => r.estado === 'PendienteAprobacion') as RecomendacionRp;

describe('alertasRecomendacion', () => {
  it('avisa al asesor de cada recomendación que le asignaron y sigue pendiente de aprobación', () => {
    const alertas = alertasRecomendacion(RECOMENDACIONES_MOCK, ASESOR_RP.nombre);
    expect(alertas.map((a) => a.id)).toContain(`rp-pendiente-${pendiente.id}`);
    const a = alertas.find((x) => x.id === `rp-pendiente-${pendiente.id}`)!;
    expect(a.titulo).toBe('Recomendación pendiente de aprobación');
    expect(a.texto).toContain(pendiente.folio);
    expect(a.texto).toContain(pendiente.asesor);
    expect(a.destino).toEqual({ ruta: '/ficha', query: { tab: 'recomendacion', rp: pendiente.id } });
  });

  it('no avisa a otro asesor ni de las que ya no están pendientes', () => {
    expect(alertasRecomendacion(RECOMENDACIONES_MOCK, 'Otra Persona')).toEqual([]);
    const aprobada = { ...pendiente, estado: 'Finalizada' } as RecomendacionRp;
    expect(alertasRecomendacion([aprobada], ASESOR_RP.nombre)).toEqual([]);
  });

  it('las de futuros clientes llevan a la página del menú', () => {
    const futura = { ...pendiente, id: 'rp-x', clienteSkandia: false } as RecomendacionRp;
    expect(alertasRecomendacion([futura], ASESOR_RP.nombre)[0].destino).toEqual({
      ruta: '/recomendacion',
      query: { rp: 'rp-x' },
    });
  });
});

describe('filtrarNotificaciones y fechaNotificacion', () => {
  const a = alertasRecomendacion(
    [
      { ...pendiente, id: 'a', folio: 'RP-A', modificada: '2026-12-01T09:00:00' },
      { ...pendiente, id: 'b', folio: 'RP-B', modificada: '2026-12-05T15:30:00' },
    ] as RecomendacionRp[],
    ASESOR_RP.nombre,
  );

  it('filtra por leídas, busca sin tildes y ordena por fecha', () => {
    const leidas = new Set(['rp-pendiente-a']);
    expect(filtrarNotificaciones(a, leidas, 'sin-leer', '', 'recientes').map((n) => n.id)).toEqual(['rp-pendiente-b']);
    expect(filtrarNotificaciones(a, leidas, 'leidas', '', 'recientes').map((n) => n.id)).toEqual(['rp-pendiente-a']);
    expect(filtrarNotificaciones(a, leidas, 'todas', 'rp-a', 'recientes')).toHaveLength(1);
    expect(filtrarNotificaciones(a, leidas, 'todas', 'aprobacion', 'antiguas').map((n) => n.id)).toEqual([
      'rp-pendiente-a',
      'rp-pendiente-b',
    ]);
  });

  it('muestra la fecha como el historial: de UTC a la hora local', () => {
    expect(fechaNotificacion('2026-12-03T10:41:00', '-0500')).toBe('3 de diciembre de 2026 • 5:41 a. m.');
  });
});

describe('NotificacionesStore', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it('cuenta la alerta como sin leer hasta que se lee, y la de una nueva asignación aparece sola', () => {
    const store = TestBed.inject(NotificacionesStore);
    const rp = TestBed.inject(RecomendacionStore);
    const inicial = store.sinLeer().length;
    expect(inicial).toBeGreaterThan(0);

    store.marcarLeida(store.sinLeer()[0]);
    expect(store.sinLeer()).toHaveLength(inicial - 1);

    // La operativa crea una y se la asigna al asesor: llega la alerta
    const nueva = rp.crear('cliente', 'PN', {});
    rp.enviarAAprobacion(nueva.id, 'Operativa de la agencia', ASESOR_RP.nombre);
    expect(store.sinLeer().some((n) => n.id === `rp-pendiente-${nueva.id}`)).toBe(true);

    // Al aprobarla, la alerta desaparece
    rp.aprobar(nueva.id);
    expect(store.todas().some((n) => n.id === `rp-pendiente-${nueva.id}`)).toBe(false);

    store.marcarTodas();
    expect(store.sinLeer()).toEqual([]);
  });
});
