import { COMPOSICION_MEZCLAS, type MezclaId } from '../data/inversion';
import {
  composicionMezcla,
  esFastTrack,
  esPersonaJuridica,
  ficDisponibles,
  filasFic,
  filasFvp,
  mezclaAsignada,
  ofertaPj,
} from './ruta';

describe('ruta, mezcla y oferta', () => {
  it('persona jurídica por NIT y Fast Track por ruta', () => {
    expect(esPersonaJuridica('NIT')).toBe(true);
    expect(esPersonaJuridica('C.C.')).toBe(false);
    expect(esFastTrack('FastTrack')).toBe(true);
    expect(esFastTrack('')).toBe(false);
  });

  it('asigna la mezcla por perfil, plazo y objetivo', () => {
    expect(mezclaAsignada('Arriesgado', 'corto', 'ahorro')).toBe('CAUTA');
    expect(mezclaAsignada('Prudente', 'largo', 'puntual')).toBe('PACIENTE');
    expect(mezclaAsignada('Observador', 'muylargo', 'ahorro')).toBe('DECIDIDA');
    expect(mezclaAsignada('Arriesgado', 'muylargo', 'ahorro')).toBe('AUDAZ');
    expect(mezclaAsignada(null, 'largo', 'ahorro')).toBeNull();
    expect(mezclaAsignada('Prudente', '', 'ahorro')).toBeNull();
  });

  it('cada mezcla suma 100% y se ordena de mayor a menor', () => {
    (Object.keys(COMPOSICION_MEZCLAS) as MezclaId[]).forEach((m) => {
      const total = composicionMezcla(m).reduce((s, [, p]) => s + p, 0);
      expect(Math.round(total * 10) / 10).toBe(100);
    });
    const paciente = composicionMezcla('PACIENTE');
    expect(paciente[0]).toEqual(['Skandia Strategist Conservador', 31.9]);
    expect(composicionMezcla(null)).toEqual([]);
  });

  it('la oferta de persona jurídica depende del ciclo de la empresa y el perfil', () => {
    expect(ofertaPj('Empresa joven', 'Arriesgado')?.texto).toBe('joven');
    expect(ofertaPj('Empresa madura', 'Observador')?.complementaria).toEqual([
      'FIC Cerrado Inmobiliario Comprar para Arrendar',
      'FICI Skandia Urbano',
    ]);
    expect(ofertaPj('', 'Prudente')).toBeNull();
  });

  it('productos ofrecidos según tipo de cliente y ruta', () => {
    expect(filasFvp(true, false)).toEqual([]);
    expect(filasFvp(false, true).every((f) => f[0] === 'Simple masivo')).toBe(true);
    expect(filasFic(true).map((f) => f[1])).toEqual([
      'FIC Skandia Efectivo',
      'FIC Skandia Monetario',
      'FIC Cerrado Skandia CAT',
    ]);
  });

  it('con la recomendación aceptada, solo los FIC recomendados y al final el FIC CAT', () => {
    expect(ficDisponibles(true, false, 'Prudente', null, false).map((f) => f[1])).toEqual([
      'FIC Skandia Efectivo',
      'FIC Skandia Monetario',
      'FIC Cerrado Skandia CAT',
    ]);
    const oferta = ofertaPj('Empresa con trayectoria', 'Prudente');
    expect(ficDisponibles(true, true, 'Prudente', oferta, false).map((f) => f[1])).toEqual([
      'FIC Skandia Efectivo',
      'FIC Skandia Monetario',
      'FIC Skandia Multiplazo',
      'FIC Cerrado Skandia CAT',
    ]);
    expect(ficDisponibles(false, false, 'Prudente', null, false).length).toBe(8);
  });
});
