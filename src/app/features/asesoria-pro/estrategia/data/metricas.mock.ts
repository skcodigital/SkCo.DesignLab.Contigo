// Métricas de Monitor por periodo para los portafolios Skandia y las mezclas Invested, calculadas sobre las mismas
// series de valor de unidad del journey: retorno del periodo, rentabilidad efectiva anual, volatilidad anualizada y su
// cociente, en %, al último día hábil. Lo que no está en Monitor (ids desconocidos, la pensión obligatoria y las
// cesantías) vuelve en `noEncontrados`; un portafolio sin historia suficiente, con las cifras en null.
import {
  ActivoMetricas,
  MetricaActivo,
  MetricasEstrategia,
  PeriodoMetricas,
} from '../interfaces/estrategia';
import { redondear } from './azar';
import { ULTIMO_DIA_HABIL, indiceHasta, sumarMeses } from './calendario';
import { nombreCorto, portafolioDe } from './catalogo.mock';
import { efectivaAnual, variacionEntre, volatilidadAnual } from './medidas';
import { mezclaDe, serieMezcla } from './mezclas';
import { SerieFondo, serieFondo } from './series';

const MESES: Readonly<Record<Exclude<PeriodoMetricas, 'ytd'>, number>> = {
  '1m': 1,
  '3m': 3,
  '6m': 6,
  '12m': 12,
  '24m': 24,
};

function buscar(a: ActivoMetricas): { nombre: string; serie: SerieFondo | null } | null {
  if (a.tipoActivo === 'mezcla') {
    const m = mezclaDe(a.idReferencia);
    return m ? { nombre: m.nombre, serie: serieMezcla(m.id) } : null;
  }
  const p = portafolioDe(a.idReferencia);
  return p?.alternativa ? { nombre: nombreCorto(p.nombre), serie: serieFondo(p.id) } : null;
}

export function metricasFicticias(
  periodo: PeriodoMetricas,
  activos: ActivoMetricas[],
): MetricasEstrategia {
  const desde =
    periodo === 'ytd'
      ? `${Number(ULTIMO_DIA_HABIL.slice(0, 4)) - 1}-12-31`
      : sumarMeses(ULTIMO_DIA_HABIL, -MESES[periodo]);
  const a = indiceHasta(desde);
  const b = indiceHasta(ULTIMO_DIA_HABIL);
  const encontrados: MetricaActivo[] = [];
  const noEncontrados: ActivoMetricas[] = [];
  for (const activo of activos) {
    const x = buscar(activo);
    if (!x) {
      noEncontrados.push(activo);
      continue;
    }
    const s = x.serie;
    const v = s && a >= s.inicio ? variacionEntre(s, a, b) : null;
    const vol = s && v !== null ? volatilidadAnual(s, a, b) : null;
    const tea = v === null ? null : redondear(efectivaAnual(v, a, b) * 100, 2);
    const volatilidad = vol === null ? null : redondear(vol * 100, 2);
    encontrados.push({
      ...activo,
      nombre: x.nombre,
      retorno: v === null ? null : redondear(v * 100, 2),
      tea,
      volatilidad,
      ratioRetornoRiesgo: tea === null || !volatilidad ? null : redondear(tea / volatilidad, 2),
    });
  }
  return { periodo, fechaCorte: ULTIMO_DIA_HABIL, activos: encontrados, noEncontrados };
}
