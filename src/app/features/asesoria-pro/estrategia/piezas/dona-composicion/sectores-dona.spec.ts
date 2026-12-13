import { angulosDona, RADIO_EXTERNO, RADIO_INTERNO, rutaTajada } from './sectores-dona';

describe('sectores-dona · la torta de recharts', () => {
  it('radios del Pie de WN: 96 % y 64 % de 125 (260 menos el margen de 5 px)', () => {
    expect(RADIO_EXTERNO).toBeCloseTo(120);
    expect(RADIO_INTERNO).toBeCloseTo(80);
  });

  it('desde las 12 en el sentido del reloj, con 1,5° entre tajadas', () => {
    const [a, b] = angulosDona([1, 1]);
    expect(a.inicio).toBe(90);
    expect(a.fin).toBeCloseTo(90 - (360 - 3) / 2);
    expect(b.inicio).toBeCloseTo(a.fin - 1.5);
    expect(b.fin).toBeCloseTo(-270 + 1.5);
  });

  it('una sola parte da la vuelta completa, sin separación', () => {
    const [a] = angulosDona([5]);
    expect(a).toEqual({ inicio: 90, fin: -270 });
    expect(rutaTajada(a)).toContain(' L ');
  });

  it('sin valores no hay tajadas; la animación arranca en cero', () => {
    expect(angulosDona([])).toEqual([]);
    expect(angulosDona([0, 0])).toEqual([]);
    const inicio = angulosDona([1, 3], 0);
    expect(inicio.every((t) => Math.abs(t.fin - t.inicio) < 1e-9)).toBe(true);
    expect(rutaTajada(inicio[0])).toBe('');
  });

  it('cada tajada lleva las esquinas redondeadas (cuatro arcos de 4 px)', () => {
    const [a] = angulosDona([2, 1, 1]);
    const d = rutaTajada(a);
    expect(d.startsWith('M ')).toBe(true);
    expect(d.match(/A4,4/g)).toHaveLength(4);
    expect(d.endsWith('Z')).toBe(true);
  });
});
