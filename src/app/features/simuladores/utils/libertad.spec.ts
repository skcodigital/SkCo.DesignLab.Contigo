import { acumular, rentaMensual, tasaMensualEa } from './libertad';

describe('Libertad financiera', () => {
  it('la tasa mensual compuesta da la efectiva anual', () => {
    expect(Math.pow(1 + tasaMensualEa(5), 12) - 1).toBeCloseTo(0.05, 10);
  });

  it('solo inversión inicial: crece a la tasa E.A.', () => {
    const r = acumular(10_000_000, 0, 5, 5, 5);
    expect(r.saldo).toBeCloseTo(10_000_000 * Math.pow(1.05, 5), 0);
    expect(r.aportes).toBe(0);
  });

  it('aportes con incremento anual: el segundo año el aporte sube', () => {
    const r = acumular(0, 100_000, 10, 2, 0);
    expect(r.aportes).toBe(100_000 * 12 + 110_000 * 12);
    expect(r.rendimientos).toBeCloseTo(0, 6);
  });

  it('la renta agota el saldo en el plazo; con 0 años es todo el monto', () => {
    expect(rentaMensual(1_200_000, 1, 0)).toBeCloseTo(100_000, 6);
    expect(rentaMensual(5_000_000, 0, 5)).toBe(5_000_000);
    expect(rentaMensual(10_000_000, 5, 5)).toBeGreaterThan(10_000_000 / 60);
  });
});
