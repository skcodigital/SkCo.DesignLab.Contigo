import { TestBed } from '@angular/core/testing';
import { ModulosStore } from './modulos.store';

describe('ModulosStore', () => {
  beforeEach(() => localStorage.removeItem('nc-dash-modulos'));

  it('arranca con Planeación Pro y Logros', () => {
    const s = TestBed.inject(ModulosStore);
    expect(s.orden()).toEqual(['planeacion', 'logros']);
  });

  it('elegir conserva el orden de los que estaban y agrega los nuevos al final, y lo recuerda', () => {
    const s = TestBed.inject(ModulosStore);
    s.aplicarSeleccion(new Set(['logros', 'agenda', 'informe']));
    expect(s.orden()).toEqual(['logros', 'agenda', 'informe']);
    expect(JSON.parse(localStorage.getItem('nc-dash-modulos')!)).toEqual(['logros', 'agenda', 'informe']);
  });

  it('organizar mueve y quita en un borrador: cancelar lo descarta y guardar lo aplica', () => {
    const s = TestBed.inject(ModulosStore);
    s.organizar();
    s.mover('logros', 0);
    s.quitar('planeacion');
    expect(s.visibles()).toEqual(['logros']);
    s.cancelarOrganizar();
    expect(s.visibles()).toEqual(['planeacion', 'logros']);

    s.organizar();
    s.mover('logros', 0);
    s.guardarOrganizar();
    expect(s.orden()).toEqual(['logros', 'planeacion']);
    expect(s.organizando()).toBe(false);
  });
});
