// Los hooks de Wealth Navigator como funciones puras: lo que llegó, lo que falló (null) y lo que aún no llega (undefined)
import type { ContratoContigo, PortafolioContigo, PuntosContigo } from '../../interfaces/contigo';
import { posicionesClienteDe, type PuntosPorContrato } from './datos';

// Datos ficticios
const contrato = (numero: string, saldo: number | null = 100): ContratoContigo => ({
  numero,
  producto: 'MFUND',
  plan: null,
  saldo,
  nombre: null,
});
const portafolio = (id: string, saldo: number): PortafolioContigo => ({
  id,
  nombre: `Portafolio ${id}`,
  producto: 'MFUND',
  serie: [],
  saldoInicial: null,
  saldoFinal: saldo,
  aportes: null,
  retiros: null,
  ganancia: null,
  tirPct: null,
  primeraCompra: null,
  fechaCorte: null,
});
const puntos = (hasta: string, ps: PortafolioContigo[]): PuntosContigo => ({
  periodo: '12m',
  desde: '2025-11-15',
  hasta,
  portafolios: { estado: 'ok', datos: ps },
});

describe('posiciones del cliente (usePosiciones)', () => {
  it('toma la fecha más reciente de los contratos que llegaron', () => {
    const p: PuntosPorContrato = {
      '1': puntos('2026-11-13', [portafolio('A', 10)]),
      '2': puntos('2026-11-15', [portafolio('B', 20)]),
      '3': puntos('2026-11-14', [portafolio('C', 30)]),
    };
    const r = posicionesClienteDe(
      { estado: 'ok', datos: [contrato('1'), contrato('2'), contrato('3')] },
      p,
    );
    expect(r.hasta).toBe('2026-11-15');
    expect(r.sinPuntos).toEqual([]);
  });

  it('lo que falló falta; lo que aún no llega no falta todavía', () => {
    const p: PuntosPorContrato = {
      '1': puntos('2026-11-13', [portafolio('A', 10)]),
      '2': null,
    };
    const r = posicionesClienteDe(
      { estado: 'ok', datos: [contrato('1'), contrato('2'), contrato('3')] },
      p,
    );
    expect(r.sinPuntos).toEqual(['2']);
    expect(r.hasta).toBe('2026-11-13');
  });

  it('sin contratos no hay fecha', () => {
    expect(posicionesClienteDe(null, {}).hasta).toBeNull();
  });
});
