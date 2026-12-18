import { colorPortafolio, filasDesempeno, fmtVariacion, sinCodigo } from './grafica-desempeno';

describe('Gráfica comparativa de desempeño', () => {
  it('cada portafolio parte de 100 y sigue su valor de unidad en base 100', () => {
    const f = filasDesempeno([
      { id: 'A', serie: [{ fecha: '2026-01-01', valor: 100 }, { fecha: '2026-02-01', valor: 110 }] },
      { id: 'B', serie: [{ fecha: '2026-02-01', valor: 50 }, { fecha: '2026-03-01', valor: 45 }] },
    ]);
    expect(f.map((x) => x['fecha'])).toEqual(['2026-01-01', '2026-02-01', '2026-03-01']);
    expect(f[0]).toEqual({ fecha: '2026-01-01', A: 100 });
    expect(f[1]?.['A']).toBeCloseTo(110);
    expect(f[1]?.['B']).toBe(100);
    expect(f[2]?.['B']).toBeCloseTo(90);
  });

  it('formatos, colores en orden fijo y nombres sin código', () => {
    expect(fmtVariacion(104.2)).toBe('104,2 (+4,2 %)');
    expect(fmtVariacion(98.7)).toBe('98,7 (−1,3 %)');
    expect(colorPortafolio(0)).toBe('var(--portafolio-1)');
    expect(colorPortafolio(6)).toBe('var(--portafolio-solo)');
    expect(sinCodigo('FPV Acciones Global / FPV_GloAcciones')).toBe('FPV Acciones Global');
  });
});
