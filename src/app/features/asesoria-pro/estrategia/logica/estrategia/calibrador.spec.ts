import {
  calibrar,
  esCerrado,
  rangoDeLimite,
  REGLAS_CALIBRADOR,
  volatilidadSimulada,
  type EntradaCalibrar,
} from './calibrador';
import { seriesFicticias } from './calibrador.fixture';
import type { Pesos } from './propuesta';

const SERIES = seriesFicticias();
const igual = (p: Pesos) => p;
const entrada = (e: Partial<EntradaCalibrar> & Pick<EntradaCalibrar, 'propuesta' | 'limite'>) => ({
  series: SERIES,
  hoy: e.propuesta,
  evaluar: igual,
  fijos: new Set<string>(),
  ...e,
});
const vol = (p: Pesos, hoy: Pesos = p) => volatilidadSimulada(SERIES, hoy, p).volatilidad!;
const suma = (p: Pesos) => Object.values(p).reduce((t, v) => t + v, 0);

describe('calibrar la distribución', () => {
  it('lleva la volatilidad debajo del tope moviendo lo justo, con enteros entre el mínimo y el máximo', () => {
    const propuesta = { ACC: 40, TEC: 30, RF: 20, LIQ: 10 };
    expect(vol(propuesta)).toBeGreaterThan(0.085);
    const r = calibrar(entrada({ propuesta, limite: { tipo: 'perfil', perfil: 'moderado' } }));
    expect(r.estado).toBe('calibrada');
    if (r.estado !== 'calibrada') return;
    expect(r.antes).toBeCloseTo(vol(propuesta), 10);
    // La volatilidad reportada es la de la simulación (la del termómetro) y queda dentro con su margen
    expect(r.despues).toBeCloseTo(vol(r.pesos, propuesta), 10);
    expect(r.despues).toBeLessThanOrEqual(0.085 - REGLAS_CALIBRADOR.margen);
    expect(suma(r.pesos)).toBe(100);
    for (const v of Object.values(r.pesos)) {
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(40);
    }
    // Sale de lo más volátil y entra a lo más estable; no se mueve de más
    expect(r.pesos['TEC']!).toBeLessThan(30);
    expect(r.pesos['LIQ']! + r.pesos['RF']!).toBeGreaterThan(30);
    expect(r.movidos).toBeGreaterThan(0);
    expect(r.movidos).toBeLessThan(45);
  });

  it('si ya está dentro del límite no cambia nada', () => {
    const propuesta = { RF: 60, LIQ: 40 };
    const r = calibrar(entrada({ propuesta, limite: { tipo: 'maxima', volatilidad: 0.085 } }));
    expect(r).toEqual({ estado: 'dentro', volatilidad: vol(propuesta) });
  });

  it('debajo de la banda del perfil sube hasta su piso', () => {
    const propuesta = { LIQ: 40, RF: 40, ACC: 10, TEC: 10 };
    expect(vol(propuesta)).toBeLessThan(0.085);
    const r = calibrar(entrada({ propuesta, limite: { tipo: 'perfil', perfil: 'agresivo' } }));
    expect(r.estado).toBe('calibrada');
    if (r.estado !== 'calibrada') return;
    expect(r.despues).toBeGreaterThanOrEqual(0.085 + REGLAS_CALIBRADOR.margen);
    expect(r.pesos['TEC']! + r.pesos['ACC']!).toBeGreaterThan(20);
  });

  it('si con esos portafolios no se llega, no cambia nada y dice hasta dónde se llega', () => {
    const propuesta = { ACC: 40, TEC: 30, RF: 30 };
    const r = calibrar(entrada({ propuesta, limite: { tipo: 'perfil', perfil: 'conservador' } }));
    expect(r.estado).toBe('no-alcanza');
    if (r.estado !== 'no-alcanza') return;
    expect(r.direccion).toBe('bajar');
    expect(r.mejor).toBeLessThan(r.antes);
    expect(r.mejor).toBeGreaterThan(0.03);
  });

  it('los fijos (un CAT y los que elige el asesor) no se mueven', () => {
    const propuesta = { CAT1: 25, TEC: 35, ACC: 20, RF: 10, LIQ: 10 };
    const r = calibrar(
      entrada({
        propuesta,
        fijos: new Set(['CAT1', 'RF']),
        limite: { tipo: 'maxima', volatilidad: 0.07 },
      }),
    );
    expect(r.estado).toBe('calibrada');
    if (r.estado !== 'calibrada') return;
    expect(r.pesos['CAT1']).toBe(25);
    expect(r.pesos['RF']).toBe(10);
    expect(r.despues).toBeLessThanOrEqual(0.07 - REGLAS_CALIBRADOR.margen);
  });

  it('con un solo portafolio que se pueda mover no hay qué calibrar', () => {
    const r = calibrar(
      entrada({
        propuesta: { CAT1: 50, TEC: 50 },
        fijos: new Set(['CAT1']),
        limite: { tipo: 'maxima', volatilidad: 0.05 },
      }),
    );
    expect(r).toEqual({ estado: 'sin-margen', movibles: 1 });
  });

  it('con dos portafolios el máximo sube lo justo para que sumen 100', () => {
    const propuesta = { ACC: 70, RF: 30 };
    const r = calibrar(entrada({ propuesta, limite: { tipo: 'maxima', volatilidad: 0.07 } }));
    expect(r.estado).toBe('calibrada');
    if (r.estado !== 'calibrada') return;
    expect(r.maximo).toBe(50);
    expect(r.pesos['ACC']!).toBeLessThanOrEqual(50);
  });

  it('sin el valor de unidad de un portafolio no calibra', () => {
    const r = calibrar(
      entrada({ propuesta: { ACC: 50, NUEVO: 50 }, limite: { tipo: 'maxima', volatilidad: 0.05 } }),
    );
    expect(r).toEqual({ estado: 'sin-datos', sinSerie: ['NUEVO'] });
  });

  it('en gestión parcial calibra lo que queda en el contrato, no solo lo que se reparte', () => {
    const hoy = { TEC: 50, ACC: 30, LIQ: 20 };
    // Se reparte el 50 % que está en TEC; ACC y LIQ siguen igual
    const evaluar = (p: Pesos): Pesos => {
      const r: Pesos = { ACC: 30, LIQ: 20 };
      for (const [id, v] of Object.entries(p)) r[id] = (r[id] ?? 0) + (v * 50) / 100;
      return r;
    };
    const propuesta = { TEC: 60, RF: 20, LIQ: 20 };
    const r = calibrar({
      series: SERIES,
      hoy,
      propuesta,
      evaluar,
      fijos: new Set(),
      limite: { tipo: 'maxima', volatilidad: 0.07 },
    });
    expect(r.estado).toBe('calibrada');
    if (r.estado !== 'calibrada') return;
    expect(r.antes).toBeCloseTo(vol(evaluar(propuesta), hoy), 10);
    expect(r.despues).toBeCloseTo(vol(evaluar(r.pesos), hoy), 10);
    expect(r.despues).toBeLessThanOrEqual(0.07 - REGLAS_CALIBRADOR.margen);
  });

  it('el límite de un perfil es su banda; los cerrados se reconocen por el nombre', () => {
    expect(rangoDeLimite({ tipo: 'perfil', perfil: 'conservador' })).toEqual({
      desde: null,
      hasta: 0.03,
    });
    expect(rangoDeLimite({ tipo: 'perfil', perfil: 'moderado' })).toEqual({
      desde: 0.03,
      hasta: 0.085,
    });
    expect(rangoDeLimite({ tipo: 'perfil', perfil: 'agresivo' })).toEqual({
      desde: 0.085,
      hasta: null,
    });
    expect(rangoDeLimite({ tipo: 'maxima', volatilidad: 0.05 })).toEqual({
      desde: null,
      hasta: 0.05,
    });
    expect(esCerrado({ name: 'CAT_Renta_Fija_Abril_2030-I' })).toBe(true);
    expect(esCerrado({ name: 'Strategist Liquidez Col' })).toBe(false);
  });

  it('la marca de venta de Contigo manda sobre el nombre', () => {
    expect(esCerrado({ name: 'Strategist Liquidez Col', disponible: false })).toBe(true);
    expect(esCerrado({ name: 'CAT_Renta_Fija_Abril_2030-I', disponible: true })).toBe(false);
    expect(esCerrado({ name: 'CAT_Renta_Fija_Abril_2030-I', disponible: null })).toBe(true);
  });
});
