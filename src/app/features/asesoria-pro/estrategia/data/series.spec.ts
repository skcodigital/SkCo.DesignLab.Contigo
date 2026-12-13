import {
  ULTIMO_DIA_HABIL,
  calendarioHistoria,
  esHabil,
  indiceHasta,
  sumarMeses,
  ventanaDe,
} from './calendario';
import { CATALOGO, PortafolioCatalogo } from './catalogo.mock';
import { CONTRATOS_ESTRATEGIA } from './contratos-estrategia.mock';
import { volatilidadAnual } from './medidas';
import { MEZCLAS_INVESTED, serieMezcla } from './mezclas';
import { fondosFicticios, serieFondo, valorEn } from './series';

const fin = calendarioHistoria().length - 1;
const vol1a = (id: string): number => {
  const s = serieFondo(id);
  if (!s) throw new Error(id);
  return (volatilidadAnual(s, indiceHasta(sumarMeses(ULTIMO_DIA_HABIL, -12)), fin) ?? 0) * 100;
};

describe('series de valor de unidad', () => {
  it('son deterministas: los mismos valores en cada corrida', () => {
    expect(valorEn('SKAUSA', '2020-03-23')).toBeCloseTo(10022.148337, 5);
    expect(valorEn('OMACTE', '2018-03-15')).toBeCloseTo(8920.275473, 5);
    expect(valorEn('SKTEMP', '2012-01-02')).toBeCloseTo(973.831662, 5);
    expect(fondosFicticios(['SKAUSA'], '2024-01-01', '2024-01-31')).toEqual(
      fondosFicticios(['SKAUSA'], '2024-01-01', '2024-01-31'),
    );
  });

  it('el último valor es el del día hábil anterior a hoy y es el valor de unidad del catálogo', () => {
    expect(ULTIMO_DIA_HABIL).toBe('2026-11-13');
    expect(esHabil(ULTIMO_DIA_HABIL)).toBe(true);
    expect(ventanaDe('12m')).toEqual({ desde: '2025-11-15', hasta: '2026-11-15' });
    for (const p of CATALOGO) {
      const r = fondosFicticios([p.id], '2026-11-01', '2026-11-16');
      if (r.estado !== 'ok') throw new Error(p.id);
      const puntos = r.datos[p.id];
      expect(puntos[puntos.length - 1]).toEqual({ fecha: ULTIMO_DIA_HABIL, valor: p.valorHoy });
      expect(puntos.every((x) => esHabil(x.fecha))).toBe(true);
    }
  });

  it('cubren al menos seis años en los portafolios de Óscar y de las mezclas', () => {
    const ids = new Set([
      ...CONTRATOS_ESTRATEGIA.flatMap((c) => c.posiciones.map((x) => x.fondo)),
      ...MEZCLAS_INVESTED.flatMap((m) => m.pesos.map(([id]) => id)),
    ]);
    for (const id of ids) {
      const r = fondosFicticios([id], '2012-01-01', '2026-11-15');
      if (r.estado !== 'ok') throw new Error(id);
      expect(r.datos[id][0].fecha <= '2020-11-13').toBe(true);
      expect(r.datos[id].every((x) => x.valor > 0)).toBe(true);
    }
    for (const m of MEZCLAS_INVESTED) {
      const s = serieMezcla(m.id);
      expect(s).not.toBeNull();
      expect(calendarioHistoria()[s?.inicio ?? fin] <= '2020-11-13').toBe(true);
    }
  });

  it('tienen volatilidades variadas para calibrar a cada perfil', () => {
    const rango = (tipos: PortafolioCatalogo['tipo'][], min: number, max: number) => {
      for (const p of CATALOGO.filter((x) => tipos.includes(x.tipo))) {
        const v = vol1a(p.id);
        expect(v, p.id).toBeGreaterThanOrEqual(min);
        expect(v, p.id).toBeLessThanOrEqual(max);
      }
    };
    rango(['liquidez'], 0.1, 1);
    rango(['renta-fija-corta', 'inmobiliario', 'cat'], 0.3, 3);
    rango(['renta-fija', 'rf-internacional', 'mixto-conservador', 'mixto-moderado'], 1, 6);
    rango(['acciones-int', 'acciones-col', 'commodities'], 12, 25);
    rango(['cripto'], 40, 80);
  });

  it('un id que no está no vuelve; sin ninguno, sin-datos', () => {
    const r = fondosFicticios(['SKAUSA', 'NOEXISTE'], '2026-11-01', '2026-11-15');
    expect(r.estado === 'ok' && Object.keys(r.datos)).toEqual(['SKAUSA']);
    expect(fondosFicticios(['NOEXISTE'], '2026-11-01', '2026-11-15').estado).toBe('sin-datos');
  });
});
