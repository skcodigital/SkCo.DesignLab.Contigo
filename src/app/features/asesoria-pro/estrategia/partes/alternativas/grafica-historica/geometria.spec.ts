import {
  ALTO_GRAFICA,
  anchoTexto,
  geometriaHistorica,
  indiceCercano,
  marcasFechas,
  marcasNumericas,
  posicionTooltip,
} from './geometria';
import type { FilaHistorica } from '../../../logica/estrategia/grafica-historica';

describe('geometría de la gráfica histórica', () => {
  it('marcas del eje vertical como Recharts: 5 marcas «lindas» que cubren los datos', () => {
    expect(marcasNumericas(98.5, 125.5)).toEqual([98, 105, 112, 119, 126]);
    expect(marcasNumericas(99.2, 136.4)).toEqual([99, 110, 121, 132, 143]);
    // Con el cero dentro, las marcas pasan por el cero
    const movil = marcasNumericas(-0.02, 0.24);
    expect(movil).toContain(0);
    expect(movil[0]!).toBeLessThanOrEqual(-0.02);
    expect(movil.at(-1)!).toBeGreaterThanOrEqual(0.24);
    expect(marcasNumericas(5, 5)).toHaveLength(5);
    expect(marcasNumericas(Number.NaN, 1)).toEqual([]);
  });

  it('las fechas se eligen de la última a la primera, con 40 px entre etiquetas y la última dentro del borde', () => {
    const x = Array.from({ length: 101 }, (_, i) => i * 10);
    const textos = x.map(() => 'abr de 24');
    const ancho = anchoTexto('abr de 24');
    const m = marcasFechas(x, textos, 0, 1000);
    expect(m.at(-1)!.i).toBe(100);
    // La última se corre a la izquierda para caber
    expect(m.at(-1)!.x).toBeCloseTo(1000 - ancho / 2);
    for (let k = 1; k < m.length; k++)
      expect(m[k]!.x - m[k - 1]!.x).toBeGreaterThanOrEqual(ancho + 40);
    expect(m[0]!.x - ancho / 2).toBeGreaterThanOrEqual(0);
  });

  it('arma el área, las rutas de cada línea y el cero', () => {
    const filas: FilaHistorica[] = [
      { fecha: '2026-01-01', hoy: 100, propuesta: 100 },
      { fecha: '2026-01-02', hoy: 104, propuesta: 99 },
      { fecha: '2026-01-03', propuesta: 102 },
    ];
    const g = geometriaHistorica(filas, ['hoy', 'propuesta'], 500, 36, (f) => f)!;
    expect(g.x0).toBe(36);
    expect(g.x1).toBe(492);
    expect(g.y1).toBe(ALTO_GRAFICA - 30);
    expect(g.xs).toEqual([36, 264, 492]);
    expect(g.rutas['hoy']!.match(/[ML]/g)).toEqual(['M', 'L']);
    expect(g.rutas['propuesta']!.match(/[ML]/g)).toEqual(['M', 'L', 'L']);
    expect(g.yCero).toBeNull();
    expect(geometriaHistorica(filas, ['hoy'], 0, 36, (f) => f)).toBeNull();
    expect(indiceCercano(g, 250)).toBe(1);
    expect(indiceCercano(g, 9999)).toBe(2);
  });

  it('el tooltip va abajo a la derecha y cambia de lado si no cabe', () => {
    const g = { x0: 36, x1: 492, y0: 8, y1: 194 };
    expect(posicionTooltip(g, 100, 50, 200, 80)).toEqual({ izq: 110, arriba: 60 });
    expect(posicionTooltip(g, 400, 150, 200, 80)).toEqual({ izq: 190, arriba: 60 });
    expect(posicionTooltip(g, 100, 150, 200, 200)).toEqual({ izq: 110, arriba: 8 });
  });
});
