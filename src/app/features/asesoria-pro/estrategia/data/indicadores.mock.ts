// Los comparables de Comparar y la barra de mercados de Monitor: divisas, tasas, índices de mercado y CDT. Cada uno
// dice cómo se mueve (precio: cargas sobre los factores de `factores.ts` y ruido propio; tasa: un nivel con ruido que
// vuelve a su camino) y por qué valores pasa en unas fechas (anclas), para que la historia se vea creíble: el dólar sube
// en 2015, 2020 y 2022, las tasas suben en 2022 y bajan desde 2024. El último valor sigue al DesignLab donde ya existe
// (TRM, euro, libra, UVR, IBR, DTF, S&P 500, COLCAP y CDT del Monitor). El dólar, el S&P 500, el Nasdaq, el COLCAP y
// el petróleo siguen los factores, que ya pasan por sus niveles (factores.ts). Cifras aproximadas e inventadas.
import { GrupoComparable, Naturaleza } from '../interfaces/contigo';
import { ULTIMO_DIA_HABIL as FIN } from './calendario';
import { Factor } from './factores';

export type ListaComparable = 'indicadores' | 'mercados' | 'cdts';

export interface DefinicionIndicador {
  id: string;
  lista: ListaComparable;
  grupo: GrupoComparable;
  nombre: string;
  naturaleza: Naturaleza;
  /** precio: camino logarítmico; tasa: nivel en puntos; indexada: crece cada día con la tasa de `base` (la UVR) */
  forma: 'precio' | 'tasa' | 'indexada';
  cargas?: Partial<Record<Factor, number>>;
  /** Precio: volatilidad anual propia (fracción); tasa: desviación diaria del ruido (puntos) */
  propia: number;
  /** [fecha, valor] por los que pasa; el último es el del último día hábil */
  anclas: readonly (readonly [string, number])[];
  /** Precio: se multiplica por la serie base (cruces de divisas); tasa: se le suma (CDT sobre la DTF) */
  base?: string;
  decimales: number;
  /** Solo trae la variación por periodo, sin serie diaria (el petróleo, como en Monitor) */
  sinSerie?: true;
}

type Def = Omit<DefinicionIndicador, 'lista' | 'grupo' | 'naturaleza'>;

const divisa = (d: Def): DefinicionIndicador => ({
  ...d,
  lista: 'indicadores',
  grupo: 'divisa',
  naturaleza: 'precio',
});
const tasa = (d: Def): DefinicionIndicador => ({
  ...d,
  lista: 'indicadores',
  grupo: 'tasa',
  naturaleza: 'tasa',
});
const mercado = (d: Def): DefinicionIndicador => ({
  ...d,
  lista: 'mercados',
  grupo: 'mercado',
  naturaleza: 'precio',
});
const IGUAL: Def['anclas'] = [
  ['2012-01-02', 1],
  [FIN, 1],
];
const CERO: Def['anclas'] = [
  ['2012-01-02', 0],
  [FIN, 0],
];

/** Plazos de los CDT y su tasa de hoy (los del Monitor del DesignLab) */
const CDTS: readonly (readonly [number, number])[] = [
  [30, 8.85],
  [60, 9.17],
  [90, 9.49],
  [180, 9.81],
  [360, 10.13],
];
const DTF_HOY = 9.31;

export const INDICADORES: readonly DefinicionIndicador[] = [
  divisa({
    id: 'ind:US$',
    nombre: 'Dólar (TRM)',
    forma: 'precio',
    cargas: { FX: 1 },
    propia: 0.005,
    decimales: 2,
    anclas: [
      ['2012-01-02', 1942],
      [FIN, 4012.35],
    ],
  }),
  divisa({
    id: 'ind:EUO',
    nombre: 'Euro',
    forma: 'precio',
    propia: 0.07,
    base: 'ind:US$',
    decimales: 2,
    anclas: [
      ['2012-01-02', 1.29],
      ['2014-05-06', 1.39],
      ['2015-03-13', 1.05],
      ['2018-02-15', 1.25],
      ['2020-03-20', 1.07],
      ['2021-01-06', 1.23],
      ['2022-09-27', 0.96],
      ['2023-07-18', 1.12],
      ['2025-01-13', 1.02],
      [FIN, 4655.1 / 4012.35],
    ],
  }),
  divisa({
    id: 'ind:GBP',
    nombre: 'Libra esterlina',
    forma: 'precio',
    propia: 0.08,
    base: 'ind:US$',
    decimales: 2,
    anclas: [
      ['2012-01-02', 1.55],
      ['2014-07-15', 1.71],
      ['2016-10-07', 1.22],
      ['2018-04-17', 1.43],
      ['2020-03-20', 1.15],
      ['2022-09-26', 1.07],
      ['2024-07-17', 1.3],
      [FIN, 5231.64 / 4012.35],
    ],
  }),
  divisa({
    id: 'ind:YEN$',
    nombre: 'Yen japonés',
    forma: 'precio',
    propia: 0.09,
    base: 'ind:US$',
    decimales: 4,
    anclas: [
      ['2012-01-02', 1 / 77],
      ['2015-06-05', 1 / 125],
      ['2016-08-15', 1 / 100],
      ['2020-01-02', 1 / 108],
      ['2022-10-21', 1 / 150],
      ['2024-07-10', 1 / 161],
      [FIN, 1 / 152.4],
    ],
  }),
  divisa({
    id: 'ind:BRL$',
    nombre: 'Real brasilero',
    forma: 'precio',
    propia: 0.13,
    base: 'ind:US$',
    decimales: 2,
    anclas: [
      ['2012-01-02', 1 / 1.86],
      ['2015-09-23', 1 / 4.17],
      ['2020-05-13', 1 / 5.88],
      ['2022-04-04', 1 / 4.6],
      ['2024-12-18', 1 / 6.27],
      [FIN, 1 / 5.42],
    ],
  }),
  divisa({
    id: 'ind:MXN$',
    nombre: 'Peso mexicano',
    forma: 'precio',
    propia: 0.11,
    base: 'ind:US$',
    decimales: 2,
    anclas: [
      ['2012-01-02', 1 / 13.9],
      ['2016-11-11', 1 / 21.4],
      ['2020-03-23', 1 / 25.1],
      ['2023-07-28', 1 / 16.7],
      ['2024-11-26', 1 / 20.8],
      [FIN, 1 / 18.6],
    ],
  }),
  tasa({
    id: 'ind:IPC',
    nombre: 'Inflación (IPC)',
    forma: 'tasa',
    propia: 0.01,
    decimales: 2,
    anclas: [
      ['2012-01-02', 3.73],
      ['2013-11-01', 1.76],
      ['2016-07-29', 8.97],
      ['2018-12-31', 3.18],
      ['2020-12-31', 1.61],
      ['2023-03-31', 13.34],
      ['2024-12-31', 5.2],
      ['2025-12-31', 5.1],
      [FIN, 4.86],
    ],
  }),
  tasa({
    id: 'ind:DTF',
    nombre: 'DTF',
    forma: 'tasa',
    propia: 0.015,
    decimales: 2,
    anclas: [
      ['2012-01-02', 5],
      ['2013-12-31', 4.06],
      ['2017-01-31', 6.9],
      ['2019-12-31', 4.48],
      ['2021-04-30', 1.95],
      ['2023-06-30', 13.42],
      ['2024-12-31', 9.15],
      ['2025-12-31', 9.05],
      [FIN, DTF_HOY],
    ],
  }),
  tasa({
    id: 'ind:IBR',
    nombre: 'IBR a 1 mes',
    forma: 'tasa',
    propia: 0.015,
    decimales: 3,
    anclas: [
      ['2012-01-02', 4.9],
      ['2013-12-31', 3.25],
      ['2016-12-30', 7.4],
      ['2019-12-31', 4.25],
      ['2021-04-30', 1.74],
      ['2023-06-30', 13.25],
      ['2024-12-31', 9.25],
      ['2025-12-31', 9],
      [FIN, 8.92],
    ],
  }),
  {
    id: 'ind:UUVR',
    lista: 'indicadores',
    grupo: 'tasa',
    nombre: 'UVR',
    naturaleza: 'precio',
    forma: 'indexada',
    propia: 0,
    base: 'ind:IPC',
    decimales: 4,
    anclas: [[FIN, 397.4182]],
  },
  mercado({
    id: 'mer:SP500',
    nombre: 'S&P 500',
    forma: 'precio',
    cargas: { G: 1 },
    propia: 0.01,
    decimales: 2,
    anclas: [
      ['2012-01-02', 1277],
      [FIN, 6248.17],
    ],
  }),
  mercado({
    id: 'mer:NASDAQ',
    nombre: 'Nasdaq',
    forma: 'precio',
    cargas: { G: 1.25 },
    propia: 0.05,
    decimales: 2,
    anclas: [
      ['2012-01-02', 2648],
      [FIN, 21480.55],
    ],
  }),
  mercado({
    id: 'mer:COLCAP',
    nombre: 'COLCAP',
    forma: 'precio',
    cargas: { C: 1 },
    propia: 0.02,
    decimales: 2,
    anclas: [
      ['2012-01-02', 1280],
      [FIN, 1712.44],
    ],
  }),
  mercado({
    id: 'mer:DXY_INDEX',
    nombre: 'Índice dólar (DXY)',
    forma: 'precio',
    cargas: { G: -0.15 },
    propia: 0.065,
    decimales: 2,
    anclas: [
      ['2012-01-03', 80.5],
      ['2015-03-13', 100.3],
      ['2018-02-15', 88.6],
      ['2020-03-19', 102.8],
      ['2021-01-06', 89.4],
      ['2022-09-27', 114.1],
      ['2023-07-14', 99.6],
      ['2025-01-13', 109.9],
      [FIN, 99.42],
    ],
  }),
  mercado({
    id: 'mer:TRM',
    nombre: 'Dólar (TRM)',
    forma: 'precio',
    propia: 0,
    base: 'ind:US$',
    decimales: 2,
    anclas: IGUAL,
  }),
  mercado({
    id: 'mer:WTI',
    nombre: 'Petróleo WTI',
    forma: 'precio',
    cargas: { K: 1.4 },
    propia: 0.15,
    decimales: 2,
    sinSerie: true,
    anclas: [
      ['2012-01-02', 102.96],
      [FIN, 63.52],
    ],
  }),
  mercado({
    id: 'mer:US10Y',
    nombre: 'Bono del Tesoro a 10 años',
    forma: 'tasa',
    propia: 0.02,
    decimales: 3,
    anclas: [
      ['2012-01-03', 1.97],
      ['2013-12-31', 3.03],
      ['2016-07-08', 1.37],
      ['2018-11-08', 3.24],
      ['2020-08-04', 0.52],
      ['2022-10-21', 4.25],
      ['2023-10-19', 4.98],
      ['2024-09-16', 3.63],
      [FIN, 4.08],
    ],
  }),
  mercado({
    id: 'mer:DTF',
    nombre: 'DTF',
    forma: 'tasa',
    propia: 0,
    base: 'ind:DTF',
    decimales: 2,
    anclas: CERO,
  }),
  ...CDTS.map(([dias, hoy]): DefinicionIndicador => ({
    id: `cdt:${dias}`,
    lista: 'cdts',
    grupo: 'cdt',
    nombre: `CDT a ${dias} días`,
    naturaleza: 'tasa',
    forma: 'tasa',
    propia: 0.004,
    base: 'ind:DTF',
    decimales: 2,
    anclas: [
      ['2012-01-02', hoy - DTF_HOY],
      [FIN, hoy - DTF_HOY],
    ],
  })),
];
