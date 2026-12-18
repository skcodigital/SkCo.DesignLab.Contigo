import { DEUDAS_INICIALES } from '../data/consolidacion.mock';
import {
  cuotaMensual,
  interesesTotales,
  leerMonto,
  leerTasa,
  participacion,
  pesos,
  porcentaje,
  resumirDeudas,
} from './consolidacion';

describe('simulador de consolidación de deuda', () => {
  it('reproduce las cuotas e intereses de cada deuda de staging', () => {
    const filas = DEUDAS_INICIALES.map((d) => [
      pesos(cuotaMensual(d.monto, d.tasa, d.plazo)),
      pesos(interesesTotales(d.monto, d.tasa, d.plazo)),
    ]);
    expect(filas).toEqual([
      ['$ 1.340.988', '$ 2.100.000'],
      ['$ 475.108', '$ 22.006.833'],
      ['$ 9.501.590', '$ 28.000.000'],
      ['$ 3.110.770', '$ 80.030.080'],
    ]);
  });

  it('reproduce el resumen de staging', () => {
    const r = resumirDeudas(DEUDAS_INICIALES);
    expect(pesos(r.montoTotal)).toBe('$ 215.000.000');
    expect(porcentaje(r.tasaPonderada, 2)).toBe('25,16%');
    expect(Math.round(r.plazoPromedio)).toBe(30);
    expect(pesos(r.cuotaTotal)).toBe('$ 14.428.456');
    expect(pesos(r.interesesTotales)).toBe('$ 132.136.913');
    expect(DEUDAS_INICIALES.map((d) => porcentaje(participacion(d.monto, r.montoTotal)))).toEqual(['7%', '9%', '47%', '37%']);
  });

  it('no divide por cero con montos o plazos vacíos', () => {
    expect(cuotaMensual(0, 20, 12)).toBe(0);
    expect(cuotaMensual(1000, 20, 0)).toBe(0);
    expect(cuotaMensual(1200, 0, 12)).toBe(100);
    expect(participacion(5, 0)).toBe(0);
    expect(resumirDeudas([])).toEqual({ montoTotal: 0, tasaPonderada: 0, plazoPromedio: 0, cuotaTotal: 0, interesesTotales: 0 });
  });

  it('lee montos y tasas como los escribe el asesor', () => {
    expect(leerMonto('$ 15.000.000')).toBe(15000000);
    expect(leerMonto('')).toBe(0);
    expect(leerTasa('16,79')).toBe(16.79);
    expect(leerTasa('16.79 %')).toBe(16.79);
    expect(leerTasa('')).toBe(0);
  });
});
