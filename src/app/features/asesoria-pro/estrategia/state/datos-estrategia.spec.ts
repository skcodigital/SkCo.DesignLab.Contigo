import { TestBed } from '@angular/core/testing';
import { DatosEstrategia } from './datos-estrategia';

describe('DatosEstrategia', () => {
  let datos: DatosEstrategia;

  beforeEach(() => {
    datos = TestBed.inject(DatosEstrategia);
  });

  it('arma las posiciones de los contratos ficticios con sus saldos', () => {
    const c = datos.contratos();
    expect(c.estado).toBe('ok');
    const pos = datos.posiciones();
    expect(pos.posiciones.length).toBeGreaterThan(0);
    expect(pos.hasta).not.toBeNull();
    expect(datos.posiciones()).toBe(pos);
  });

  it('diagnostica el portafolio con las fichas de los portafolios con saldo', () => {
    const d = datos.diagnostico(null);
    expect(d.pos.posiciones.length).toBeGreaterThan(0);
    expect(d.clase.sinDato).toBeLessThan(100);
    expect(datos.diagnostico(null)).toBe(d);
  });

  it('trae las alternativas con la referencia Invested del perfil', () => {
    const a = datos.alternativas(null);
    expect(a.fondos.length).toBeGreaterThan(0);
    expect(a.mezclas.length).toBeGreaterThan(0);
  });

  it('calcula «Cómo le fue» de los contratos marcados', () => {
    const numeros = datos.posiciones().posiciones.map((p) => p.contrato);
    const d = datos.desempeno([...new Set(numeros)], '12m');
    expect(d.filas.length).toBeGreaterThan(0);
  });

  it('memoriza por argumentos sin importar el orden de los contratos', () => {
    expect(datos.puntos('12m', ['b', 'a'])).toBe(datos.puntos('12m', ['a', 'b']));
  });
});
