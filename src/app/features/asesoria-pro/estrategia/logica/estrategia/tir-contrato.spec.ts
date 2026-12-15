import { TestBed } from '@angular/core/testing';
import type { MovimientoPortafolio, PortafolioContigo } from '../../interfaces/contigo';
import { DatosEstrategia } from '../../state/datos-estrategia';
import { AYUDA_TIR_CONTRATO, tirDeContrato, xirr } from './tir-contrato';

const portafolio = (
  id: string,
  inicio: [string, number],
  fin: [string, number],
  tirPct: number | null,
  movimientos?: MovimientoPortafolio[],
): PortafolioContigo => {
  const aportes = (movimientos ?? [])
    .filter((m) => m.tipo === 'aporte')
    .reduce((s, m) => s + m.monto, 0);
  const retiros = (movimientos ?? [])
    .filter((m) => m.tipo === 'retiro')
    .reduce((s, m) => s + m.monto, 0);
  return {
    id,
    nombre: id,
    producto: 'MFUND',
    serie: [
      { fecha: inicio[0], valorUnidad: 1, valorUnidadNormalizado: 100, saldo: inicio[1] },
      { fecha: fin[0], valorUnidad: 1, valorUnidadNormalizado: 100, saldo: fin[1] },
    ],
    saldoInicial: inicio[1],
    saldoFinal: fin[1],
    aportes,
    retiros,
    ganancia: fin[1] - inicio[1] - aportes + retiros,
    tirPct,
    primeraCompra: inicio[0],
    fechaCorte: fin[0],
    movimientos,
  };
};

describe('TIR del contrato en las fichas (regla de Monitor)', () => {
  it('con un solo portafolio es la TIR que entrega Contigo', () => {
    const r = tirDeContrato([portafolio('A', ['2025-12-12', 100], ['2026-12-11', 108], 8.12)]);
    expect(r).toEqual({ tir: 8.12, fuente: 'contigo' });
  });

  it('con varios se calcula con los flujos del contrato, no con el promedio ponderado de sus TIR', () => {
    // A gana 20 % en el año; B entra a mitad de año y no gana nada. Ponderado por saldo daría cerca de 10,9 %.
    const r = tirDeContrato([
      portafolio('A', ['2025-01-01', 100], ['2026-01-01', 120], 20),
      portafolio('B', ['2025-07-02', 100], ['2026-01-01', 100], 0),
    ]);
    expect(r.fuente).toBe('calculada');
    expect(r.tir).toBeGreaterThan(13.3);
    expect(r.tir).toBeLessThan(13.7);
  });

  it('cuenta los aportes y retiros de cada portafolio en su fecha', () => {
    const aporte: MovimientoPortafolio = {
      fecha: '2025-07-02',
      tipo: 'aporte',
      monto: 100,
      unidades: 100,
      valorUnidad: 1,
      contrato: 'C',
    };
    const conAporte = tirDeContrato([
      portafolio('A', ['2025-01-01', 100], ['2026-01-01', 220], null, [aporte]),
      portafolio('B', ['2025-01-01', 100], ['2026-01-01', 100], 0),
    ]);
    // −200 el primer día, −100 a mitad de año y +320 al final
    expect(conAporte.tir).toBeCloseTo(
      xirr([
        { fecha: '2025-01-01', monto: -200 },
        { fecha: '2025-07-02', monto: -100 },
        { fecha: '2026-01-01', monto: 320 },
      ]) as number,
      6,
    );
  });

  it('sin los aportes y retiros de un portafolio que los tuvo, o sin TIR de Contigo, no se inventa', () => {
    const sinMovimientos = portafolio('A', ['2025-01-01', 100], ['2026-01-01', 220], null);
    sinMovimientos.aportes = 100;
    expect(
      tirDeContrato([sinMovimientos, portafolio('B', ['2025-01-01', 100], ['2026-01-01', 100], 0)]),
    ).toEqual({
      tir: null,
      fuente: null,
    });
    expect(
      tirDeContrato([portafolio('A', ['2025-01-01', 100], ['2026-01-01', 110], null)]),
    ).toEqual({
      tir: null,
      fuente: null,
    });
    expect(tirDeContrato([])).toEqual({ tir: null, fuente: null });
  });

  it('con los datos del laboratorio, cada ficha dice de dónde sale su TIR', () => {
    const d = TestBed.inject(DatosEstrategia);
    const tirs = d.desempenoContratos();
    expect(tirs.length).toBeGreaterThan(1);
    for (const t of tirs) {
      expect(t.tir === null).toBe(t.fuente === null);
      if (t.fuente) expect(AYUDA_TIR_CONTRATO[t.fuente]).toContain('como en Monitor');
    }
    expect(tirs.some((t) => t.fuente === 'calculada')).toBe(true);
  });
});
