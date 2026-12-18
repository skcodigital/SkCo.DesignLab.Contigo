import { TestBed } from '@angular/core/testing';
import { ASESOR_RP, CLIENTE_FICHA_RP } from '../data/recomendaciones.mock';
import { AsistenteStore } from './asistente.store';
import { RecomendacionStore } from './recomendacion.store';

describe('Recomendación pendiente de ejemplo', () => {
  it('llega completa al asesor: se puede aprobar sin llenar nada', () => {
    TestBed.configureTestingModule({ providers: [AsistenteStore] });
    const recomendaciones = TestBed.inject(RecomendacionStore);
    const asistente = TestBed.inject(AsistenteStore);
    const pendiente = recomendaciones.historial('cliente').find((r) => r.estado === 'PendienteAprobacion')!;
    asistente.precargar(pendiente.respuestas);
    asistente.activarRevision();
    asistente.precargarDesdeContigo({
      cliente: { ...CLIENTE_FICHA_RP },
      asesor: { nombre: ASESOR_RP.nombre, documento: ASESOR_RP.documento, correo: ASESOR_RP.correo },
    });
    expect(asistente.errores()).toEqual([]);
  });
});
