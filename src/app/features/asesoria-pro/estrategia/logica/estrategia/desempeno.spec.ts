import type { PortafolioContigo } from '../../interfaces/contigo';
import { filasDesempeno, hayCompartidos, serieUnidad, variacionDe } from './desempeno';

const port = (
  id: string,
  saldo: number | null,
  extra: Partial<PortafolioContigo> = {},
): PortafolioContigo => ({
  id,
  nombre: `Portafolio ${id}`,
  producto: 'MFUND',
  serie: [
    { fecha: '2026-01-01', valorUnidad: 10, valorUnidadNormalizado: 100, saldo },
    { fecha: '2026-06-30', valorUnidad: 11, valorUnidadNormalizado: 110, saldo },
  ],
  saldoInicial: saldo,
  saldoFinal: saldo,
  aportes: 10,
  retiros: null,
  ganancia: 5,
  tirPct: 7,
  primeraCompra: null,
  fechaCorte: null,
  ...extra,
});

describe('Cómo le fue: portafolios de los contratos marcados en el periodo', () => {
  it('un portafolio en un solo contrato: sus cifras y su TIR tal cual las da Contigo', () => {
    const [f] = filasDesempeno({ '1': [port('A', 300)] }, ['1'], null);
    expect(f).toMatchObject({
      id: 'A',
      contratos: ['1'],
      saldo: 300,
      aportes: 10,
      ganancia: 5,
      tirPct: 7,
    });
    expect(f?.variacion).toBeCloseTo(0.1, 9);
    expect(f?.tirPendiente).toBe(false);
  });

  it('en varios contratos usa lo que Contigo consolida; su TIR nunca se promedia aquí', () => {
    const porContrato = {
      '1': [port('A', 300, { tirPct: 2 })],
      '2': [port('A', 100, { tirPct: 20 })],
    };
    expect(hayCompartidos(porContrato, ['1', '2'])).toBe(true);
    // Mientras llega la consolidada: suma lo que se puede sumar y la TIR queda pendiente
    const [pendiente] = filasDesempeno(porContrato, ['1', '2'], null, true);
    expect(pendiente).toMatchObject({
      saldo: 400,
      aportes: 20,
      ganancia: 10,
      tirPct: null,
      tirPendiente: true,
    });
    // Con la consolidada, sus cifras
    const [lista] = filasDesempeno(
      porContrato,
      ['1', '2'],
      [port('A', 401, { tirPct: 4.5, ganancia: 11 })],
    );
    expect(lista).toMatchObject({ saldo: 401, ganancia: 11, tirPct: 4.5, tirPendiente: false });
    // Si la consolidada no lo trae, la TIR queda sin dato (no pendiente)
    const [sinDato] = filasDesempeno(porContrato, ['1', '2'], []);
    expect(sinDato).toMatchObject({ saldo: 400, tirPct: null, tirPendiente: false });
  });

  it('solo los contratos marcados, sin los portafolios en cero, de mayor a menor saldo', () => {
    const filas = filasDesempeno(
      { '1': [port('A', 100), port('B', 0)], '2': [port('C', 500)], '3': [port('D', 900)] },
      ['1', '2'],
      null,
    );
    expect(filas.map((f) => f.id)).toEqual(['C', 'A']);
    expect(hayCompartidos({ '1': [port('A', 100)], '2': [port('A', 0)] }, ['1', '2'])).toBe(false);
  });

  it('la serie es el valor de unidad de Contigo, sin días vacíos; sin dos puntos no hay variación', () => {
    const p = port('A', 1, {
      serie: [
        { fecha: '2026-01-01', valorUnidad: 10, valorUnidadNormalizado: null, saldo: 1 },
        { fecha: '2026-01-02', valorUnidad: null, valorUnidadNormalizado: null, saldo: 1 },
      ],
    });
    expect(serieUnidad(p)).toEqual([{ fecha: '2026-01-01', valor: 10 }]);
    expect(variacionDe(serieUnidad(p))).toBeNull();
  });
});
