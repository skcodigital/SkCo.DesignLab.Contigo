import { TestBed } from '@angular/core/testing';
import { CasosEstrategia, DEMORAS_MS } from './casos-estrategia';
import { DatosEstrategia } from './datos-estrategia';

describe('CasosEstrategia', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  // El caso queda en localStorage: sin limpiarlo, los specs que corren después leen otro caso.
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('empieza en el caso completo y sin demoras: nada queda consultando', () => {
    const casos = TestBed.inject(CasosEstrategia);
    expect(casos.caso()).toBe('completo');
    expect(casos.demoras()).toBe(false);
    expect(casos.consultando('contratos')).toBe(false);
  });

  it('con demoras, cada consulta tarda lo suyo la primera vez y después se reutiliza', () => {
    vi.useFakeTimers();
    const casos = TestBed.inject(CasosEstrategia);
    casos.cambiarDemoras(true);
    expect(sessionStorage.getItem('nc-estrategia-demoras')).toBe('si');
    expect(casos.consultando('contratos')).toBe(true);
    expect(casos.consultando('mercado')).toBe(true);
    vi.advanceTimersByTime(DEMORAS_MS.contratos);
    expect(casos.consultando('contratos')).toBe(false);
    expect(casos.consultando('mercado')).toBe(DEMORAS_MS.mercado > DEMORAS_MS.contratos);
    // Otra clave del mismo tipo es otra consulta
    expect(casos.consultando('fondos', 'SKAUSA')).toBe(true);
    vi.advanceTimersByTime(DEMORAS_MS.fondos);
    expect(casos.consultando('fondos', 'SKAUSA')).toBe(false);
    // Volver a consultar (otro caso, empezar de nuevo) hace esperar otra vez
    casos.consultarDeNuevo();
    expect(casos.consultando('contratos')).toBe(true);
    casos.cambiarDemoras(false);
    expect(casos.consultando('contratos')).toBe(false);
  });

  it('el caso se recuerda y cambia lo que entregan los datos', () => {
    const casos = TestBed.inject(CasosEstrategia);
    const datos = TestBed.inject(DatosEstrategia);
    const antes = datos.contratos();
    expect(datos.perfil().ultima.estado).toBe('ok');
    casos.elegir('sin-rp');
    expect(localStorage.getItem('nc-estrategia-caso')).toBe('sin-rp');
    expect(datos.perfil().ultima.estado).toBe('sin-datos');
    casos.elegir('un-contrato');
    const despues = datos.contratos();
    expect(despues.estado === 'ok' && despues.datos.length).toBeLessThan(
      antes.estado === 'ok' ? antes.datos.length : 0,
    );
    casos.elegir('completo');
    expect(datos.contratos()).toBe(antes);
  });

  it('lee el caso guardado; uno que no existe vuelve al completo', () => {
    localStorage.setItem('nc-estrategia-caso', 'sin-respuesta');
    expect(TestBed.inject(CasosEstrategia).caso()).toBe('sin-respuesta');
    TestBed.resetTestingModule();
    localStorage.setItem('nc-estrategia-caso', 'otro');
    expect(TestBed.inject(CasosEstrategia).caso()).toBe('completo');
  });
});
