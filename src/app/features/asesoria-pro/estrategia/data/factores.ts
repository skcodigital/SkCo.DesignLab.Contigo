// Los factores de mercado ficticios que mueven los valores de unidad: acciones globales (en dólares), acciones de
// Colombia, precio de la renta fija en pesos, dólar/peso, inmobiliario, criptoactivos y materias primas. Cada portafolio
// y cada indicador se arma con cargas sobre ellos más un ruido propio, así que se mueven juntos como en la realidad (las
// acciones de EE. UU. y las globales caen el mismo día, el dólar sube cuando caen las acciones). Unos episodios fijos
// (marzo de 2020, 2022…) dan caídas y recuperaciones para la máxima caída y los años malos, y unas anclas hacen pasar
// las acciones, el dólar y las materias primas por niveles parecidos a los de los índices. Todo inventado y estable.
import { aleatorio, normalDe, semilla } from './azar';
import { calendarioHistoria, indiceDesde, indiceHasta } from './calendario';

export type Factor = 'G' | 'C' | 'R' | 'FX' | 'I' | 'B' | 'K';

/** Volatilidad anual de cada factor */
const VOLATILIDAD: Readonly<Record<Factor, number>> = {
  G: 0.16,
  C: 0.18,
  R: 0.03,
  FX: 0.11,
  I: 0.015,
  B: 0.55,
  K: 0.22,
};

/** Correlación del dólar con las acciones globales (el dólar sube cuando caen) */
const CORRELACION_FX_G = -0.4;

/** Episodios: el cambio total (logarítmico) de un factor repartido entre los días hábiles de un tramo */
const EPISODIOS: readonly { factor: Factor; desde: string; hasta: string; total: number }[] = [
  { factor: 'G', desde: '2020-02-20', hasta: '2020-03-23', total: -0.38 },
  { factor: 'G', desde: '2020-03-24', hasta: '2020-08-31', total: 0.33 },
  { factor: 'G', desde: '2022-01-04', hasta: '2022-10-12', total: -0.25 },
  { factor: 'G', desde: '2022-10-13', hasta: '2023-07-31', total: 0.18 },
  { factor: 'G', desde: '2025-02-20', hasta: '2025-04-08', total: -0.17 },
  { factor: 'G', desde: '2025-04-09', hasta: '2025-07-31', total: 0.18 },
  { factor: 'C', desde: '2020-02-20', hasta: '2020-03-23', total: -0.45 },
  { factor: 'C', desde: '2020-03-24', hasta: '2021-01-29', total: 0.25 },
  { factor: 'C', desde: '2021-05-03', hasta: '2022-11-04', total: -0.2 },
  { factor: 'C', desde: '2025-01-02', hasta: '2025-12-31', total: 0.35 },
  { factor: 'FX', desde: '2020-02-20', hasta: '2020-03-23', total: 0.18 },
  { factor: 'FX', desde: '2020-03-24', hasta: '2020-06-30', total: -0.1 },
  { factor: 'FX', desde: '2022-01-04', hasta: '2022-11-04', total: 0.25 },
  { factor: 'FX', desde: '2022-11-07', hasta: '2023-07-31', total: -0.22 },
  { factor: 'FX', desde: '2025-01-02', hasta: '2026-11-13', total: -0.1 },
  { factor: 'R', desde: '2021-06-01', hasta: '2022-10-31', total: -0.12 },
  { factor: 'R', desde: '2022-11-01', hasta: '2023-12-29', total: 0.11 },
  { factor: 'B', desde: '2024-03-04', hasta: '2024-08-05', total: -0.3 },
  { factor: 'B', desde: '2024-08-06', hasta: '2024-12-17', total: 0.55 },
  { factor: 'B', desde: '2025-10-06', hasta: '2026-11-13', total: -0.3 },
  { factor: 'K', desde: '2020-02-20', hasta: '2020-04-21', total: -0.5 },
  { factor: 'K', desde: '2020-04-22', hasta: '2021-12-31', total: 0.55 },
  { factor: 'K', desde: '2022-03-01', hasta: '2022-06-08', total: 0.25 },
  { factor: 'K', desde: '2022-06-09', hasta: '2023-03-31', total: -0.3 },
];

type Anclas = readonly (readonly [string, number])[];

/**
 * Niveles por los que pasan las acciones globales (en puntos del S&P 500), las de Colombia (del COLCAP), el dólar (la
 * TRM) y las materias primas (un índice en 100 al inicio): cada tramo entre dos anclas lleva su cambio total y el ruido
 * diario se conserva. Así los portafolios y los índices de la barra de mercados cuentan la misma historia. Aproximados.
 */
const ANCLAS: Partial<Record<Factor, Anclas>> = {
  G: [
    ['2012-01-02', 1277],
    ['2012-12-31', 1426],
    ['2013-12-31', 1848],
    ['2014-12-31', 2059],
    ['2015-12-31', 2044],
    ['2016-12-30', 2239],
    ['2017-12-29', 2674],
    ['2018-12-31', 2507],
    ['2019-12-31', 3231],
    ['2020-02-19', 3386],
    ['2020-03-23', 2237],
    ['2020-12-31', 3756],
    ['2021-12-31', 4766],
    ['2022-10-12', 3577],
    ['2022-12-30', 3840],
    ['2023-12-29', 4770],
    ['2024-12-31', 5882],
    ['2025-02-19', 6100],
    ['2025-04-08', 4982],
    ['2025-06-30', 5550],
    ['2025-11-13', 5350],
    ['2025-12-31', 5450],
    ['2026-03-31', 5700],
    ['2026-06-30', 5950],
    ['2026-09-30', 6150],
    ['2026-10-30', 6230],
    ['2026-11-13', 6248.17],
  ],
  C: [
    ['2012-01-02', 1280],
    ['2012-12-31', 1480],
    ['2013-12-31', 1300],
    ['2014-12-31', 1250],
    ['2015-12-31', 1050],
    ['2016-12-30', 1210],
    ['2017-12-29', 1510],
    ['2018-12-31', 1330],
    ['2019-12-31', 1660],
    ['2020-03-18', 940],
    ['2020-12-31', 1440],
    ['2021-12-31', 1410],
    ['2022-11-04', 1180],
    ['2022-12-30', 1290],
    ['2023-12-29', 1200],
    ['2024-12-31', 1380],
    ['2025-11-13', 1560],
    ['2025-12-31', 1640],
    ['2026-11-13', 1712.44],
  ],
  FX: [
    ['2012-01-02', 1942],
    ['2012-12-31', 1768],
    ['2013-12-31', 1927],
    ['2014-12-31', 2392],
    ['2015-12-31', 3149],
    ['2016-12-30', 3000],
    ['2017-12-29', 2984],
    ['2018-12-31', 3250],
    ['2019-12-31', 3277],
    ['2020-03-19', 4150],
    ['2020-12-31', 3432],
    ['2021-12-31', 3981],
    ['2022-11-04', 5060],
    ['2022-12-30', 4810],
    ['2023-12-29', 3822],
    ['2024-12-31', 4409],
    ['2025-06-30', 4100],
    ['2025-11-13', 4130],
    ['2026-03-31', 3880],
    ['2026-07-31', 3900],
    ['2026-09-30', 3920],
    ['2026-11-13', 4012.35],
  ],
  K: [
    ['2012-01-02', 100],
    ['2014-06-30', 98],
    ['2015-12-31', 55],
    ['2018-05-31', 75],
    ['2020-04-21', 45],
    ['2022-06-08', 105],
    ['2023-12-29', 80],
    ['2025-11-13', 82],
    ['2025-12-31', 85],
    ['2026-11-13', 86],
  ],
};

/** Reparte en cada tramo entre anclas lo que le falta para llegar al nivel de la siguiente */
function anclarTramos(choques: Float64Array, anclas: Anclas): void {
  const n = choques.length;
  const base = anclas[0][1];
  const p = anclas.map(([f, v]) => ({
    k: Math.max(0, Math.min(n - 1, indiceHasta(f))),
    t: Math.log(v / base),
  }));
  const acumulado = new Float64Array(n);
  for (let i = 1; i < n; i++) acumulado[i] = acumulado[i - 1] + choques[i];
  for (let j = 0; j + 1 < p.length; j++) {
    const a = p[j];
    const b = p[j + 1];
    if (b.k <= a.k) continue;
    const ajuste = (b.t - a.t - (acumulado[b.k] - acumulado[a.k])) / (b.k - a.k);
    for (let i = a.k + 1; i <= b.k; i++) choques[i] += ajuste;
  }
}

export const FACTORES: readonly Factor[] = ['G', 'C', 'R', 'FX', 'I', 'B', 'K'];

let memoria: Readonly<Record<Factor, Float64Array>> | null = null;

function generar(): Record<Factor, Float64Array> {
  const n = calendarioHistoria().length;
  const diario = Math.sqrt(1 / 252);
  const choques = {} as Record<Factor, Float64Array>;
  const normales = new Map<Factor, () => number>(
    FACTORES.map((f) => [f, normalDe(aleatorio(semilla(`factor:${f}`)))]),
  );
  const zG = new Float64Array(n);
  for (const f of FACTORES) {
    const z = normales.get(f) ?? (() => 0);
    const serie = new Float64Array(n);
    for (let i = 1; i < n; i++) {
      let e = z();
      if (f === 'G') zG[i] = e;
      if (f === 'FX') e = CORRELACION_FX_G * zG[i] + Math.sqrt(1 - CORRELACION_FX_G ** 2) * e;
      serie[i] = VOLATILIDAD[f] * diario * e;
    }
    choques[f] = serie;
  }
  for (const ep of EPISODIOS) {
    const a = indiceDesde(ep.desde);
    const b = indiceHasta(ep.hasta);
    if (b < a) continue;
    const porDia = ep.total / (b - a + 1);
    for (let i = Math.max(1, a); i <= b; i++) choques[ep.factor][i] += porDia;
  }
  for (const f of FACTORES) {
    const anclas = ANCLAS[f];
    if (anclas) anclarTramos(choques[f], anclas);
  }
  return choques;
}

/** Choque diario (logarítmico) de cada factor en cada día del calendario de la historia; el día 0 no se mueve */
export function choquesFactores(): Readonly<Record<Factor, Float64Array>> {
  return (memoria ??= generar());
}
