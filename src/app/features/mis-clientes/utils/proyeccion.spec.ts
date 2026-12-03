import { BASE_CARTERA, historico, impactoClientes, mesRelativo, proyectar } from './proyeccion';

describe('Mis clientes · proyección de la cartera', () => {
  it('ambos escenarios parten del saldo de hoy y el seguimiento siempre queda por encima', () => {
    const con = proyectar(12, 'con');
    const sin = proyectar(12, 'sin');
    expect(con.length).toBe(13);
    expect(con[0]).toBe(BASE_CARTERA.saldo);
    expect(sin[0]).toBe(BASE_CARTERA.saldo);
    for (let i = 1; i < con.length; i++) expect(con[i]).toBeGreaterThan(sin[i]);
  });

  it('la diferencia en juego crece con el horizonte', () => {
    const dif = (m: number) => proyectar(m, 'con')[m] - proyectar(m, 'sin')[m];
    expect(dif(6)).toBeGreaterThan(dif(3));
    expect(dif(12)).toBeGreaterThan(dif(6));
  });

  it('el histórico termina exactamente en el saldo de hoy', () => {
    const h = historico(6);
    expect(h.length).toBe(7);
    expect(h[6]).toBe(BASE_CARTERA.saldo);
  });

  it('impacto en clientes: con seguimiento se pierden menos y se venden más productos', () => {
    const con = impactoClientes('con');
    const sin = impactoClientes('sin');
    expect(con.perdidos + con.retenidos).toBe(BASE_CARTERA.clientesEnRiesgo);
    expect(con.perdidos).toBeLessThan(sin.perdidos);
    expect(con.nuevosProductos).toBeGreaterThan(sin.nuevosProductos);
  });

  it('nombra los meses relativos a hoy', () => {
    const hoy = new Date(2026, 11, 2);
    expect(mesRelativo(hoy, 0)).toBe('dic 26');
    expect(mesRelativo(hoy, -6)).toBe('jun 26');
    expect(mesRelativo(hoy, 1)).toBe('ene 27');
  });
});
