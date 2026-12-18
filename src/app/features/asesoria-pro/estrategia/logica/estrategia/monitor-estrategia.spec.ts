import {
  acordeAlPerfil,
  cerradosMonitor,
  TITULO_CERRADO,
  TITULO_CERRADO_SIN_VENTA,
  textoReglaPerfil,
  repartirLibres,
  ponerYRepartir,
  repartir,
  fechasPeriodo,
  filasMonitor,
  fracciones,
  ID_ACTUAL,
  ID_NUEVA,
  idsMonitor,
  lineasMonitor,
  seriesMonitor,
} from './monitor-estrategia';
import type { DatosHistoricos } from './historicos';

const nombres = (id: string) => `Nombre ${id}`;

describe('monitor de la estrategia', () => {
  const hoy = { a: 30, b: 70 };
  const nueva = { B: 50, C: 50 };

  it('ordena los de hoy por peso y luego los que entran', () => {
    expect(idsMonitor(hoy, nueva)).toEqual(['B', 'A', 'C']);
  });

  it('lleva los pesos a fracción aunque no sumen 100', () => {
    expect(fracciones({ x: 20, y: 20 })).toEqual({ X: 0.5, Y: 0.5 });
  });

  it('simula las dos estrategias y cada portafolio solo', () => {
    const l = lineasMonitor(hoy, nueva, ['B', 'A', 'C']);
    expect(l.map((x) => x.id)).toEqual([ID_ACTUAL, ID_NUEVA, 'B', 'A', 'C']);
    expect(l[2]!.pesos).toEqual({ B: 100 });
    expect(lineasMonitor(hoy, {}, ['B', 'A']).map((x) => x.id)).toEqual([ID_ACTUAL, 'B', 'A']);
  });

  it('marca lo que entra y lo que sale, con sus pesos', () => {
    const f = filasMonitor(hoy, nueva, idsMonitor(hoy, nueva), null, nombres);
    expect(f.map((x) => x.tipo)).toEqual(['actual', 'nueva', 'portafolio', 'portafolio', 'portafolio']);
    const a = f.find((x) => x.id === 'A')!;
    const c = f.find((x) => x.id === 'C')!;
    expect(a).toMatchObject({ pesoHoy: 0.3, pesoNueva: 0, sale: true, entra: false });
    expect(c).toMatchObject({ pesoHoy: 0, pesoNueva: 0.5, sale: false, entra: true });
  });

  it('sin estrategia nueva no hay fila nueva ni pesos nuevos', () => {
    const f = filasMonitor(hoy, {}, idsMonitor(hoy, {}), null, nombres);
    expect(f.some((x) => x.tipo === 'nueva')).toBe(false);
    expect(f.every((x) => x.pesoNueva === null)).toBe(true);
  });

  it('dibuja solo las filas con serie', () => {
    const h = {
      alineados: { porLinea: { [ID_ACTUAL]: [{ fecha: '2026-01-01', valor: 100 }, { fecha: '2026-02-01', valor: 101 }] } },
      metricas: {},
    } as unknown as DatosHistoricos;
    const f = filasMonitor(hoy, {}, ['B', 'A'], h, nombres);
    expect(seriesMonitor(f, h).map((s) => s.id)).toEqual([ID_ACTUAL]);
  });

  it('solo deja agregar portafolios de su perfil o de menor riesgo', () => {
    expect(acordeAlPerfil('Conservador', 'MODERADO')).toBe(true);
    expect(acordeAlPerfil('Moderado', 'MODERADO')).toBe(true);
    expect(acordeAlPerfil('Mayor riesgo', 'MODERADO')).toBe(false);
    expect(acordeAlPerfil('Moderado', 'CONSERVADOR')).toBe(false);
    expect(acordeAlPerfil(null, 'MODERADO')).toBe(false);
    expect(acordeAlPerfil('Conservador', null)).toBe(false);
    expect(textoReglaPerfil('MODERADO')).toBe(
      'Puedes agregar cualquier portafolio Multifund o FIC. Los que están por encima de su perfil Moderado se marcan: si los propones, explícale al cliente que se sale de su perfil.',
    );
  });

  it('los cerrados (fijos) conservan su porcentaje al escribir, quitar o repartir', () => {
    const fijos = new Set(['CAT']);
    expect(ponerYRepartir({ A: 50, B: 30, CAT: 20 }, 'A', 60, fijos)).toEqual({ A: 60, B: 20, CAT: 20 });
    expect(ponerYRepartir({ A: 50, B: 30, CAT: 20 }, 'A', 95, fijos)).toEqual({ A: 80, B: 0, CAT: 20 });
    expect(repartirLibres({ A: 50, CAT: 20 }, fijos)).toEqual({ A: 80, CAT: 20 });
    expect(repartirLibres({ A: 70, B: 10, CAT: 20 }, fijos, true)).toEqual({ A: 40, B: 40, CAT: 20 });
  });

  it('al escribir un porcentaje reparte el resto en proporción, en enteros que suman 100', () => {
    expect(ponerYRepartir({ A: 50, B: 30, C: 20 }, 'A', 60)).toEqual({ A: 60, B: 24, C: 16 });
    expect(repartir(['A', 'B', 'C'], {}, 100)).toEqual({ A: 34, B: 33, C: 33 });
  });

  it('calcula las fechas de cada periodo', () => {
    expect(fechasPeriodo('3m', '2026-12-14')).toEqual({ desde: '2026-09-14', hasta: '2026-12-14' });
    expect(fechasPeriodo('inicio', '2026-12-14').desde).toBe('2000-01-01');
  });
});

describe('monitor de la estrategia: lo cerrado no se ajusta ni se quita', () => {
  // Nombres como los de Contigo, datos ficticios
  const NOMBRES: Record<string, string> = {
    LIQ: 'FPV Strategist Liquidez Col',
    RF29: 'FVP Renta Fija Marzo 2029-I',
    CAT27: 'FVP Especial CAT 4/11/2027',
    CAT30: 'FVP Especial CAT 30/04/2030',
  };
  const n = (id: string) => NOMBRES[id] ?? id;

  it('la marca de venta de Contigo manda; sin ella, el nombre', () => {
    const marcas = new Map<string, boolean | null>([
      ['LIQ', true],
      ['RF29', false],
      ['CAT27', null],
      ['CAT30', true],
    ]);
    const c = cerradosMonitor(['LIQ', 'RF29', 'CAT27', 'CAT30'], n, marcas);
    expect([...c.keys()]).toEqual(['RF29', 'CAT27']);
    expect(c.get('RF29')).toBe(TITULO_CERRADO_SIN_VENTA);
    expect(c.get('CAT27')).toBe(TITULO_CERRADO);
  });

  it('un portafolio que entra (sin marca del cliente) sigue el nombre; la marca se busca con el id en mayúsculas', () => {
    const marcas = new Map<string, boolean | null>([['RF29', false]]);
    const c = cerradosMonitor(['CAT30', 'LIQ'], n, marcas);
    expect([...c.entries()]).toEqual([['CAT30', TITULO_CERRADO]]);
    const enMinusculas = cerradosMonitor(['rf29'], (id) => n(id.toUpperCase()), marcas);
    expect(enMinusculas.get('rf29')).toBe(TITULO_CERRADO_SIN_VENTA);
  });
});
