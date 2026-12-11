import {
  caidaMaxima,
  estadisticasVentanas,
  rendimientosAnuales,
  VENTANA_PERIODO,
  VENTANAS,
  VENTANAS_TABLA,
} from './calculos';

describe('tabla de ventanas bajo cada gráfica', () => {
  // Serie diaria de 400 días: sube cada día salvo los días múltiplos de 10, que baja un poco
  const serie = Array.from({ length: 401 }, (_, i) => ({
    fecha: new Date(Date.UTC(2025, 0, 1) + i * 86_400_000).toISOString().slice(0, 10),
    valor: 0,
  }));
  serie.reduce((v, x, i) => {
    const sig = i === 0 ? 1000 : i % 10 === 0 ? v * 0.999 : v * 1.0003;
    x.valor = sig;
    return sig;
  }, 1000);

  it('calcula 30, 90, 180 días, el año corrido y el año', () => {
    const stats = estadisticasVentanas(serie);
    expect(stats.map((s) => s?.id)).toEqual(['30d', '90d', '180d', 'ytd', '365d']);
    // La serie termina el 5 feb 2026: el año corrido va desde el 31 dic 2025, 36 días
    expect(stats.map((s) => s?.dias)).toEqual([30, 90, 180, 36, 365]);
    const fin = serie.at(-1)!.valor;
    const cierre = serie.find((x) => x.fecha === '2025-12-31')!.valor;
    expect(stats[3]?.cambio).toBeCloseTo(fin / cierre - 1, 10);
  });

  it('la primera columna es el periodo elegido: la serie completa', () => {
    expect(VENTANAS_TABLA.map((v) => v.id)).toEqual([
      'periodo',
      '30d',
      '90d',
      '180d',
      'ytd',
      '365d',
    ]);
    expect(VENTANAS_TABLA[0]?.largo).toBe('Periodo seleccionado');
    const periodo = estadisticasVentanas(serie, VENTANAS_TABLA)[0];
    expect(periodo?.cambio).toBeCloseTo(serie.at(-1)!.valor / serie[0]!.valor - 1, 10);
    expect(periodo?.dias).toBe(400);
  });

  it('el cambio de 30 días es el último valor sobre el de 30 días atrás y el EA lo anualiza', () => {
    const [s30] = estadisticasVentanas(serie);
    const fin = serie.at(-1)!.valor;
    const base = serie.at(-31)!.valor;
    expect(s30?.cambio).toBeCloseTo(fin / base - 1, 10);
    expect(s30?.ea).toBeCloseTo(Math.pow(fin / base, 365 / 30) - 1, 10);
  });

  it('cuenta los días en que la unidad subió: 27 de 30 cuando baja cada 10 días', () => {
    const [s30] = estadisticasVentanas(serie);
    expect(s30?.positivos).toBe(27);
    expect(s30?.conDato).toBe(30);
    expect(s30?.pctPositivos).toBeCloseTo(0.9, 10);
  });

  it('una ventana que el periodo elegido no alcanza queda vacía, no se estima', () => {
    const tresMeses = serie.slice(-91);
    const [s30, s90, s180, sYtd, sAnio] = estadisticasVentanas(tresMeses);
    expect(s30).not.toBeNull();
    expect(s90).not.toBeNull();
    expect(s180).toBeNull();
    // Tres meses hasta el 5 feb alcanzan el cierre del año anterior
    expect(sYtd).not.toBeNull();
    expect(sAnio).toBeNull();
    // Un mes no lo alcanza
    expect(estadisticasVentanas(serie.slice(-20))[3]).toBeNull();
  });

  it('sin datos no hay ninguna ventana', () => {
    expect(estadisticasVentanas([])).toEqual([null, null, null, null, null]);
  });
});

describe('máxima caída y años (lote 2)', () => {
  const p = (fecha: string, valor: number) => ({ fecha, valor });

  it('la mayor caída va del punto más alto al más bajo que vino después, con los días hasta volver al pico', () => {
    const c = caidaMaxima([
      p('2026-01-01', 100),
      p('2026-01-10', 110),
      p('2026-01-20', 99),
      p('2026-02-01', 105),
      p('2026-02-15', 111),
      p('2026-03-01', 104),
    ]);
    expect(c?.caida).toBeCloseTo(99 / 110 - 1, 10);
    expect(c?.pico).toEqual({ fecha: '2026-01-10', valor: 110 });
    expect(c?.piso).toEqual({ fecha: '2026-01-20', valor: 99 });
    expect(c?.diasCaida).toBe(10);
    expect(c?.recuperacion).toBe('2026-02-15');
    expect(c?.diasRecuperacion).toBe(26);
  });

  it('sin recuperar al último dato no inventa la recuperación; una serie que solo sube no tiene caídas', () => {
    const c = caidaMaxima([
      p('2026-01-01', 100),
      p('2026-01-02', 120),
      p('2026-01-03', 90),
      p('2026-01-04', 100),
    ]);
    expect(c?.caida).toBeCloseTo(-0.25, 10);
    expect(c?.recuperacion).toBeNull();
    expect(c?.diasRecuperacion).toBeNull();
    expect(caidaMaxima([p('2026-01-01', 100), p('2026-01-02', 101)])?.caida).toBe(0);
    expect(caidaMaxima([p('2026-01-01', 100)])).toBeNull();
  });

  it('cada ventana trae su propia caída: la de 30 días solo mira esos días', () => {
    const serie = [
      p('2026-01-01', 100),
      p('2026-01-15', 80),
      p('2026-02-01', 100),
      p('2026-02-20', 102),
      p('2026-03-10', 101),
    ];
    const [periodo, d30] = estadisticasVentanas(serie, [VENTANA_PERIODO, VENTANAS[0]!]);
    expect(periodo?.caida?.caida).toBeCloseTo(-0.2, 10);
    expect(d30?.caida?.caida).toBeCloseTo(101 / 102 - 1, 10);
  });

  it('los años cuentan solo completos, de cierre a cierre de diciembre, con holgura de festivos', () => {
    const serie = [
      p('2023-12-29', 100),
      p('2024-06-30', 104),
      p('2024-12-30', 110),
      p('2025-06-30', 99),
      p('2025-12-31', 104.5),
      p('2026-11-30', 115),
    ];
    const anios = rendimientosAnuales(serie);
    expect(anios.map((a) => a.anio)).toEqual([2024, 2025]);
    expect(anios[0]?.cambio).toBeCloseTo(0.1, 10);
    expect(anios[1]?.cambio).toBeCloseTo(-0.05, 10);
  });

  it('un año que la serie no cubre completo no se estima: ni el primero a medias ni el año en curso', () => {
    expect(
      rendimientosAnuales([p('2025-03-01', 100), p('2025-12-31', 110), p('2026-11-30', 120)]),
    ).toEqual([]);
    // Arranca el primer día hábil del año: vale como cierre del anterior, como en las ventanas
    expect(rendimientosAnuales([p('2025-01-02', 100), p('2025-12-31', 108)])).toEqual([
      { anio: 2025, cambio: expect.closeTo(0.08, 10) },
    ]);
  });
});
