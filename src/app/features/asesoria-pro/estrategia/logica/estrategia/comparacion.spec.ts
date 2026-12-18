import { ALERTA_PERFIL_DECISION, ALERTA_PERFIL_TITULO, alertaPerfil } from './comparacion';
import { alinearHistoricos, metricasHistorico, rentabilidadMovil, type Punto } from './historico';
import { movimientosDistribucion } from './movimientos';
import { lecturaPerfil } from './perfil-volatilidad';

/** Una serie diaria desde `desde`, con el valor que da `f` en el día i */
const diaria = (desde: string, dias: number, f: (i: number) => number): Punto[] =>
  Array.from({ length: dias }, (_, i) => ({
    fecha: new Date(Date.parse(`${desde}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10),
    valor: f(i),
  }));

describe('lote 3: las distribuciones comparadas arrancan el mismo día', () => {
  it('la que empieza más tarde fija el inicio de todas, en base 100, y se dice qué portafolio lo limita', () => {
    const series = {
      A: diaria('2025-01-01', 40, (i) => 10 + i * 0.1),
      B: diaria('2025-01-11', 30, () => 50),
    };
    const a = alinearHistoricos(series, [
      { id: 'hoy', pesos: { A: 100 } },
      { id: 'propuesta', pesos: { A: 50, B: 50 } },
    ]);
    expect(a.inicio).toBe('2025-01-11');
    expect(a.limita).toBe('B');
    expect(a.porLinea['hoy']![0]).toEqual({ fecha: '2025-01-11', valor: 100 });
    expect(a.porLinea['propuesta']![0]!.valor).toBe(100);
    expect(a.porLinea['hoy']!.length).toBe(a.porLinea['propuesta']!.length);
  });

  it('un portafolio sin serie no deja armar ninguna línea (no se rellena)', () => {
    const a = alinearHistoricos({ A: diaria('2025-01-01', 20, () => 10) }, [
      { id: 'hoy', pesos: { A: 100 } },
      { id: 'propuesta', pesos: { A: 50, Z: 50 } },
    ]);
    expect(a.sinSerie).toEqual(['Z']);
    expect(a.porLinea).toEqual({});
  });
});

describe('lote 3: métricas de una distribución simulada', () => {
  it('variación, efectiva anual, volatilidad, máxima caída y años completos', () => {
    // Sube 10 % en 2024, cae 20 % a mitad de 2025 y cierra 2025 arriba
    const puntos: Punto[] = [
      { fecha: '2023-12-29', valor: 100 },
      ...diaria('2024-01-01', 366, (i) => 100 + (10 * (i + 1)) / 366),
      ...diaria('2025-01-01', 180, (i) => 110 - (22 * (i + 1)) / 180),
      ...diaria('2025-06-30', 185, (i) => 88 + (32 * (i + 1)) / 185),
      ...diaria('2026-01-01', 30, () => 120),
    ];
    const m = metricasHistorico(puntos)!;
    expect(m.acumulada).toBeCloseTo(0.2, 6);
    expect(m.anual).not.toBeNull();
    expect(m.anual!).toBeLessThan(m.acumulada);
    expect(m.volatilidad).toBeGreaterThan(0);
    expect(m.caida!.caida).toBeCloseTo(88 / 110 - 1, 6);
    expect(m.anios.map((a) => a.anio)).toEqual([2024, 2025]);
    expect(m.mejor!.anio).toBe(2024);
    expect(m.peor!.anio).toBe(2025);
  });

  it('con menos de un año no se lleva a un año, y con un solo año completo no hay mejor ni peor', () => {
    const corta = metricasHistorico(diaria('2025-03-01', 100, (i) => 100 + i))!;
    expect(corta.anual).toBeNull();
    expect(corta.mejor).toBeNull();
    const unAnio = metricasHistorico([
      { fecha: '2024-12-31', valor: 100 },
      ...diaria('2025-01-01', 400, (i) => 100 + i / 10),
    ])!;
    expect(unAnio.anios).toHaveLength(1);
    expect(unAnio.mejor).toBeNull();
    expect(unAnio.peor).toBeNull();
    expect(metricasHistorico([{ fecha: '2025-01-01', valor: 100 }])).toBeNull();
  });
});

describe('lote 3: rentabilidad móvil a 12 meses', () => {
  it('empieza cuando hay un año de historia y compara con el dato de hace un año', () => {
    const s = diaria('2024-01-01', 500, (i) => 100 * 1.0002 ** i);
    const m = rentabilidadMovil(s);
    expect(m[0]!.fecha).toBe('2024-12-31');
    expect(m[0]!.valor).toBeCloseTo(1.0002 ** 365 - 1, 8);
    expect(m.at(-1)!.fecha).toBe(s.at(-1)!.fecha);
  });

  it('sin el dato de hace un año (más de una semana de hueco) ese día no tiene valor', () => {
    const s = [
      { fecha: '2024-01-01', valor: 100 },
      { fecha: '2025-01-20', valor: 110 },
      { fecha: '2025-02-01', valor: 112 },
    ];
    expect(rentabilidadMovil(s)).toEqual([]);
  });
});

describe('lote 3: qué saldría y qué entraría', () => {
  it('reparte el saldo de hoy con la distribución: primero lo que sale y luego lo que entra', () => {
    const m = movimientosDistribucion({ a: 600, B: 400 }, { B: 30, C: 70 })!;
    expect(m.total).toBe(1000);
    expect(m.filas.map((f) => [f.id, Math.round(f.cambio)])).toEqual([
      ['A', -600],
      ['B', -100],
      ['C', 700],
    ]);
    expect(m.sale).toBeCloseTo(700, 6);
    expect(m.entra).toBeCloseTo(700, 6);
  });

  it('redondear la distribución de hoy no mueve plata (menos de medio punto es sin cambio)', () => {
    // El constructor arranca con la distribución de hoy en enteros: 34, 33 y 33
    const m = movimientosDistribucion({ A: 333.4, B: 333.3, C: 333.3 }, { A: 34, B: 33, C: 33 })!;
    expect(m.filas.every((f) => f.cambio === 0)).toBe(true);
    expect(m.sale).toBe(0);
    // Mover un punto de verdad sí cuenta: C pasa de 33 a 43
    const n = movimientosDistribucion({ A: 333.4, B: 333.3, C: 333.3 }, { A: 34, B: 23, C: 43 })!;
    expect(n.filas.map((f) => f.id)).toEqual(['B', 'C', 'A']);
    expect(n.filas[2]!.cambio).toBe(0);
    expect(movimientosDistribucion({}, { A: 100 })).toBeNull();
    expect(movimientosDistribucion({ A: 100 }, {})).toBeNull();
  });
});

describe('lote 3: alerta por perfil', () => {
  it('compara la banda de la volatilidad con el perfil de la Recomendación Profesional o de los contratos', () => {
    expect(lecturaPerfil(0.05, { modo: 'recomendacion', perfiles: ['moderado'] })).toMatchObject({
      estado: 'coincide',
      fuente: 'recomendacion',
    });
    expect(lecturaPerfil(0.12, { modo: 'perfil', perfiles: ['moderado'] })).toMatchObject({
      estado: 'no-coincide',
      perfil: 'moderado',
      fuente: 'contratos',
      direccion: 'mas',
    });
    expect(lecturaPerfil(0.02, { modo: 'perfil', perfiles: ['agresivo'] })).toMatchObject({
      estado: 'no-coincide',
      direccion: 'menos',
    });
  });

  it('sin perfil o con perfiles distintos no hay una sola alerta; sin volatilidad no hay lectura', () => {
    expect(lecturaPerfil(0.05, { modo: 'sin-perfil', perfiles: [] }).estado).toBe('sin-perfil');
    expect(
      lecturaPerfil(0.05, { modo: 'varios-perfiles', perfiles: ['conservador', 'moderado'] }),
    ).toMatchObject({ estado: 'varios-perfiles', coincide: true });
    expect(lecturaPerfil(null, { modo: 'perfil', perfiles: ['moderado'] }).estado).toBe(
      'sin-volatilidad',
    );
    expect(lecturaPerfil(0.05, null).estado).toBe('sin-perfil');
  });

  it('avisa sin bloquear: dice que el cliente decide y que al cierre se hace la Recomendación Profesional', () => {
    const lectura = lecturaPerfil(0.12, { modo: 'recomendacion', perfiles: ['moderado'] });
    const alerta = alertaPerfil(lectura, 0.12, '3a');
    expect(alerta?.titulo).toBe(ALERTA_PERFIL_TITULO);
    expect(alerta?.texto).toMatch(/^Con los datos en los últimos 3 años se movió como un perfil /);
    expect(alerta?.texto).toContain(
      'tiene más riesgo del que corresponde a su perfil moderado de su última Recomendación Profesional.',
    );
    expect(alerta?.texto.endsWith(ALERTA_PERFIL_DECISION)).toBe(true);
    expect(ALERTA_PERFIL_DECISION).toContain('se aparta de la recomendación de Skandia');
    // Sin alerta cuando corresponde o sin volatilidad
    expect(
      alertaPerfil(lecturaPerfil(0.05, { modo: 'perfil', perfiles: ['moderado'] }), 0.05, '3a'),
    ).toBeNull();
    expect(alertaPerfil(lectura, null, '3a')).toBeNull();
  });
});
