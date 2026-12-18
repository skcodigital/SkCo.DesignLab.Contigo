import { describe, expect, it } from 'vitest';
import { FUNCIONES_EN_CONTIGO } from '../constants/pipeline';
import { buscarFuncion, contratoDestino, diasParaApagado, esAporte } from './pipeline';

describe('apagado de Pipeline', () => {
  it('cuenta los días por fecha, sin importar la hora', () => {
    expect(diasParaApagado(new Date(2026, 11, 4, 8, 0))).toBe(11);
    expect(diasParaApagado(new Date(2026, 11, 4, 23, 59))).toBe(11);
    expect(diasParaApagado(new Date(2026, 11, 14, 18, 0))).toBe(1);
    expect(diasParaApagado(new Date(2026, 11, 15, 9, 0))).toBe(0);
    expect(diasParaApagado(new Date(2027, 1, 1))).toBeLessThan(0);
  });

  it('busca la función por su id', () => {
    expect(buscarFuncion('aportes').titulo).toBe('Detalle de aportes');
    expect(buscarFuncion('rentabilidades').seccion).toBe('comportamiento');
  });

  it('se queda en el contrato actual si la función está ahí; si no, abre el primero donde está', () => {
    const saldos = buscarFuncion('saldos-fechas');
    const movimientos = buscarFuncion('movimientos');
    const permanencia = buscarFuncion('permanencia');
    expect(contratoDestino(saldos, 'fic')).toBe('fic');
    expect(contratoDestino(saldos, null)).toBe('mf');
    expect(contratoDestino(movimientos, 'mf')).toBe('fic');
    expect(contratoDestino(permanencia, 'fic')).toBe('mf');
  });

  it('cada función abre un contrato del DesignLab', () => {
    expect(FUNCIONES_EN_CONTIGO.map((f) => f.id)).toEqual([
      'movimientos',
      'aportes',
      'saldos-fechas',
      'permanencia',
      'rentabilidades',
    ]);
    FUNCIONES_EN_CONTIGO.forEach((f) => expect(f.tipos.length).toBeGreaterThan(0));
  });

  it('reconoce los aportes entre los movimientos', () => {
    expect(esAporte('Adición')).toBe(true);
    expect(esAporte('Aporte extraordinario')).toBe(true);
    expect(esAporte('Retiro parcial')).toBe(false);
    expect(esAporte('Ajuste')).toBe(false);
  });
});
