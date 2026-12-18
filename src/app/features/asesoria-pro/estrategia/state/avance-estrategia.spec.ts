import { TestBed } from '@angular/core/testing';
import { AvanceEstrategia } from './avance-estrategia';
import { CasosEstrategia } from './casos-estrategia';

describe('AvanceEstrategia', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });
  // El caso se guarda en el navegador: se deja el completo para las demás pruebas
  afterEach(() => {
    TestBed.inject(CasosEstrategia).elegir('completo');
    sessionStorage.clear();
    localStorage.clear();
  });

  it('con contratos de Multifund deja avanzar, aunque otro servicio no responda', () => {
    const casos = TestBed.inject(CasosEstrategia);
    const avance = TestBed.inject(AvanceEstrategia);
    casos.elegir('completo');
    expect(avance.sinContrato()).toBe(false);
    casos.elegir('sin-respuesta');
    expect(avance.sinContrato()).toBe(false);
  });

  it('sin contratos de Multifund no deja pasar del paso 1', () => {
    TestBed.inject(CasosEstrategia).elegir('sin-voluntario');
    expect(TestBed.inject(AvanceEstrategia).sinContrato()).toBe(true);
  });
});
