import { seleccionInicial, seleccionValida, tipoProducto, deLosContratos } from './contratos';
import { historicoRebalanceado, resumenHistorico, fechasVentana } from './historico';
import { avanceObjetivo, mesesEntre, textoPlazo } from './objetivo';
import {
  partesIguales,
  pesosDeSaldos,
  pesosResultantes,
  pesosValidos,
  redondear,
  sumaPesos,
} from './propuesta';

describe('contratos de la conversación', () => {
  const contratos = [
    { numero: '1', producto: 'MFUND' },
    { numero: '2', producto: 'FIC' },
    { numero: '3', producto: 'FPOB' },
    { numero: '4', producto: 'CES' },
  ];

  it('solo pensión voluntaria y FIC se pueden marcar; obligatorias y cesantías no', () => {
    expect(tipoProducto('MFUND')).toBe('voluntaria');
    expect(tipoProducto('FIC')).toBe('fic');
    expect(tipoProducto('CES')).toBe('cesantias');
    expect(tipoProducto('FPOB')).toBe('obligatoria');
    expect(seleccionValida(['1', '3', '4', '9'], contratos)).toEqual(['1']);
  });

  it('al abrir, uno solo: el de la misión; si no, el preferido (menos diversificado); si no, el primero', () => {
    expect(seleccionInicial(['2'], contratos)).toEqual(['2']);
    expect(seleccionInicial(['3'], contratos)).toEqual(['1']);
    expect(seleccionInicial([], contratos, '2')).toEqual(['2']);
    expect(seleccionInicial([], contratos, '3')).toEqual(['1']);
    expect(seleccionValida(['2', '1'], contratos)).toEqual(['2']);
  });

  it('filtra las posiciones por los contratos marcados', () => {
    const pos = [
      { contrato: '1', saldo: 10 },
      { contrato: '2', saldo: 20 },
    ];
    expect(deLosContratos(pos, ['2'])).toEqual([{ contrato: '2', saldo: 20 }]);
    expect(deLosContratos(pos, null)).toHaveLength(2);
  });
});

describe('objetivo de la revisión', () => {
  it('cuánto representa hoy el saldo y cuánto falta, sin proyectar', () => {
    const a = avanceObjetivo({ meta: 200_000_000, fecha: '2030-12-01' }, 50_000_000, '2026-12-01');
    expect(a.pct).toBeCloseTo(25);
    expect(a.faltante).toBe(150_000_000);
    expect(a.meses).toBe(48);
    expect(a.horizonte).toBe('mediano');
    expect(avanceObjetivo({ meta: null, fecha: null }, 1, '2026-12-01')).toEqual({
      pct: null,
      faltante: null,
      meses: null,
      horizonte: null,
    });
  });

  it('los meses cuentan completos y el plazo se lee en años y meses', () => {
    expect(mesesEntre('2026-12-15', '2027-01-14')).toBe(0);
    expect(mesesEntre('2026-12-15', '2027-01-15')).toBe(1);
    expect(textoPlazo(51)).toBe('4 años y 3 meses');
    expect(textoPlazo(1)).toBe('1 mes');
  });
});

describe('propuesta de Alternativas', () => {
  const hoy = pesosDeSaldos([
    { portafolio: 'a', saldo: 60 },
    { portafolio: 'B', saldo: 40 },
  ]);

  it('la distribución de hoy sale de los saldos', () => {
    expect(hoy).toEqual({ A: 60, B: 40 });
  });

  it('redondea a enteros que suman 100 sin partes vacías', () => {
    expect(redondear({ A: 33.4, B: 33.3, C: 33.3, D: 0.2 })).toEqual({ A: 34, B: 33, C: 33 });
    expect(sumaPesos(redondear({ A: 60.6, B: 39.4 }))).toBe(100);
    // Muchos pequeños que suben al redondear no le quitan puntos al grande
    expect(redondear({ A: 58.7, B: 2.6, C: 2.5, D: 2.5, E: 33.7 })).toEqual({
      A: 59,
      B: 3,
      C: 2,
      D: 2,
      E: 34,
    });
  });

  it('partes iguales suman 100', () => {
    const p = partesIguales(['X', 'Y', 'Z']);
    expect(sumaPesos(p)).toBe(100);
    expect(pesosValidos(p)).toBe(true);
    expect(pesosValidos({ X: 50, Y: 40 })).toBe(false);
  });

  it('total reemplaza todo; parcial reparte solo un portafolio; aportes no cambia lo invertido', () => {
    const propuesta = { C: 50, D: 50 };
    expect(pesosResultantes('total', hoy, propuesta, null)).toEqual(propuesta);
    expect(pesosResultantes('parcial', hoy, propuesta, 'a')).toEqual({ B: 40, C: 30, D: 30 });
    expect(pesosResultantes('parcial', hoy, propuesta, null)).toBeNull();
    expect(pesosResultantes('aportes', hoy, propuesta, null)).toEqual(hoy);
    expect(pesosResultantes('total', hoy, { C: 90 }, null)).toBeNull();
  });
});

describe('histórico con rebalanceo mensual', () => {
  const serie = (valores: [string, number][]) =>
    valores.map(([fecha, valor]) => ({ fecha, valor }));

  it('un solo portafolio sigue su valor de unidad en base 100', () => {
    const h = historicoRebalanceado(
      {
        A: serie([
          ['2026-01-02', 10],
          ['2026-01-03', 11],
          ['2026-02-02', 12],
        ]),
      },
      { A: 100 },
    );
    expect(h.puntos.map((p) => Math.round(p.valor * 100) / 100)).toEqual([100, 110, 120]);
    expect(h.limitaInicio).toBeNull();
  });

  it('arranca cuando todos tienen datos, rebalancea al cambiar de mes y no rellena lo que falta', () => {
    const h = historicoRebalanceado(
      {
        A: serie([
          ['2026-01-02', 10],
          ['2026-01-05', 20],
          ['2026-02-02', 20],
          ['2026-02-03', 10],
        ]),
        B: serie([
          ['2026-01-05', 5],
          ['2026-02-02', 5],
          ['2026-02-03', 5],
        ]),
      },
      { A: 50, B: 50 },
    );
    // Empieza el 5 de enero (B no tiene antes)
    expect(h.desde).toBe('2026-01-05');
    expect(h.limitaInicio).toBe('B');
    // 2 de febrero: sin cambios de precio sigue en 100 y rebalancea; el 3 A cae a la mitad → 75
    expect(h.puntos.map((p) => p.valor)).toEqual([100, 100, 75]);
    expect(resumenHistorico(h.puntos)).toEqual({ acumulada: -25, peorCaida: -25 });
  });

  it('si todos empiezan el mismo día, ninguno limita el inicio', () => {
    const h = historicoRebalanceado(
      {
        A: serie([
          ['2026-01-02', 10],
          ['2026-01-03', 10],
        ]),
        B: serie([
          ['2026-01-02', 5],
          ['2026-01-03', 5],
        ]),
      },
      { A: 50, B: 50 },
    );
    expect(h.limitaInicio).toBeNull();
  });

  it('sin la serie de un portafolio con peso no arma la línea', () => {
    const h = historicoRebalanceado({ A: serie([['2026-01-02', 10]]) }, { A: 50, Z: 50 });
    expect(h.puntos).toEqual([]);
    expect(h.sinSerie).toEqual(['Z']);
  });

  it('la ventana termina hoy', () => {
    expect(fechasVentana('3a', '2026-12-01')).toEqual({ desde: '2023-12-01', hasta: '2026-12-01' });
  });
});
