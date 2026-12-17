// Catálogo ficticio de portafolios del journey: los del Fondo Voluntario de Pensión que usan los contratos de Óscar,
// las mezclas Invested y Autogestión (ids y nombres públicos de `recomendacion/data/fondos.ts`), más el de la pensión
// obligatoria y el de las cesantías de Óscar. El nombre es el de Contigo («FPV Acciones USA / FPV_USAAcciones», el
// mismo de `asesoria-pro/data/contratos.mock.ts`). Cada portafolio dice cómo se mueve su valor de unidad (rentabilidad
// anual, cargas sobre los factores de `factores.ts` y ruido propio) y qué documento tiene. El valor de unidad de hoy
// sigue al DesignLab donde ya existe (Liquidez Col de la ficha, Strategist del Monitor). Cifras inventadas. El orden es
// el del catálogo, como llega (los abiertos y los especiales mezclados): las listas lo reordenan con principales.ts.
import { Factor } from './factores';

/** Qué plantilla de ficha usa (data/plantillas-ficha.ts) */
export type TipoPortafolio =
  | 'liquidez'
  | 'liquidez-usd'
  | 'renta-fija-corta'
  | 'renta-fija'
  | 'rf-internacional'
  | 'mixto-conservador'
  | 'mixto-moderado'
  | 'mixto-mayor'
  | 'alternativo'
  | 'commodities'
  | 'acciones-col'
  | 'acciones-col-unica'
  | 'acciones-int'
  | 'cripto'
  | 'inmobiliario'
  | 'cat'
  | 'obligatoria'
  | 'cesantias';

export interface PortafolioCatalogo {
  id: string;
  /** Nombre en Contigo */
  nombre: string;
  tipo: TipoPortafolio;
  /**
   * Clasificación del catálogo de portafolios de Contigo (su categoría: «FPV - Abiertos», «FPV - Especiales»,
   * «FPV - CAT», los FIC, «Pensiones obligatorias», «Cesantías», «Seguros» o «Sin clasificación»). Con el perfil y el
   * nombre, ordena las listas de portafolios y dice cuáles se pueden agregar (logica/portafolios/principales.ts)
   */
  clasificacion: string | null;
  /**
   * Perfil del portafolio en el catálogo de Contigo: «Conservador», «Moderado» o «Agresivo» (Contigo a veces escribe
   * «Arriesgado»; «NA» es sin perfil). El color de la lista
   */
  perfil: string;
  /** Primer día con valor de unidad (inicio de operaciones) */
  inicio: string;
  /** Valor de unidad del último día hábil */
  valorHoy: number;
  /**
   * Rentabilidad anual propia, aparte de lo que dan los factores (las acciones y el dólar ya suben con los suyos), en
   * fracción: en los de acciones es casi cero o negativa (sus costos o su rezago frente al índice)
   */
  rentabilidad: number;
  /**
   * Variación del valor de unidad en los últimos 12 meses, en %, cuando el DesignLab ya la muestra (la rentabilidad
   * de cada portafolio en el acompañamiento al retirar): la serie se inclina en su último año para darla
   */
  ultimoAnio?: number;
  /** Cargas sobre los factores de mercado */
  cargas: Partial<Record<Factor, number>>;
  /** Volatilidad anual propia (idiosincrática), en fracción */
  propia: number;
  /** Documento guardado: ficha técnica, solo informe mensual o ninguno («sin ficha») */
  documento: 'ficha_tecnica' | 'informe_mensual' | null;
  /** La ficha guardada es la del mes anterior */
  fichaMesAnterior?: true;
  /** Emisores propios de una clase de activo (reemplazan los de la plantilla): [emisor, fracción de la clase] */
  emisores?: Readonly<Record<string, readonly (readonly [string, number])[]>>;
  /**
   * Tiene métricas en Alternativas (los portafolios Skandia del FVP y los FIC, metricas.mock.ts). Qué se puede agregar
   * a una estrategia no lo dice esta marca sino la regla de principales.ts (clasificación y fecha del valor de unidad)
   */
  alternativa: boolean;
}

const p = (x: PortafolioCatalogo): PortafolioCatalogo => x;

export const CATALOGO: readonly PortafolioCatalogo[] = [
  p({
    id: 'SKTEMP',
    nombre: 'FPV Strategist Liquidez Col / FPV_ColLiquidez',
    tipo: 'liquidez',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Conservador',
    inicio: '2012-01-02',
    valorHoy: 2847.550228,
    rentabilidad: 0.072,
    ultimoAnio: 6.52,
    cargas: { R: 0.05 },
    propia: 0.004,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SKESVI',
    nombre: 'FPV Especial Vista / FPV_GloVista',
    tipo: 'liquidez',
    clasificacion: 'FPV - Especiales',
    perfil: 'Conservador',
    inicio: '2014-06-02',
    valorHoy: 1563.284102,
    rentabilidad: 0.068,
    cargas: {},
    propia: 0.0025,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SKPRO2',
    nombre: 'FVP Skandia PRO / FVP_SKPRO',
    tipo: 'renta-fija-corta',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Conservador',
    inicio: '2013-02-01',
    valorHoy: 15210.447318,
    rentabilidad: 0.08,
    ultimoAnio: 10.95,
    cargas: { R: 0.25 },
    propia: 0.008,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SKMONY',
    nombre: 'FPV Liquidez USA / FPV_USALiquidez',
    tipo: 'liquidez-usd',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Moderado',
    inicio: '2014-03-03',
    valorHoy: 11874.339207,
    rentabilidad: 0.03,
    cargas: { FX: 0.95 },
    propia: 0.003,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SKERFL',
    nombre: 'FPV Bonos Colombia Plus / FPV_ColBonoPlus',
    tipo: 'renta-fija',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Moderado',
    inicio: '2012-01-02',
    valorHoy: 24187.936514,
    rentabilidad: 0.09,
    cargas: { R: 1.2 },
    propia: 0.012,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SKMMK',
    nombre: 'FPV Strategist Conservador / FPV_GloConserva',
    tipo: 'mixto-conservador',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Conservador',
    inicio: '2012-01-02',
    valorHoy: 13542.18,
    rentabilidad: 0.074,
    cargas: { R: 0.5, G: 0.08, FX: 0.05 },
    propia: 0.008,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SKCOLX',
    nombre: 'FPV Strategist Moderado / FPV_GloModerado',
    tipo: 'mixto-moderado',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Moderado',
    inicio: '2012-01-02',
    valorHoy: 15873.42,
    rentabilidad: 0.065,
    cargas: { R: 0.7, G: 0.2, FX: 0.12, C: 0.05 },
    propia: 0.01,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SKBOGL',
    nombre: 'FPV Renta Fija Global / FPV_GloRtaFija',
    tipo: 'rf-internacional',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Moderado',
    inicio: '2013-08-01',
    valorHoy: 12436.051843,
    rentabilidad: 0.051,
    cargas: { FX: 0.25, R: 0.2 },
    propia: 0.02,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SKEXTP',
    nombre: 'FPV Strat. Sostenible M.Riesgo / FPV_GloMRiesgo',
    tipo: 'mixto-mayor',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Agresivo',
    inicio: '2016-09-01',
    valorHoy: 17325.660421,
    rentabilidad: 0.005,
    cargas: { G: 0.55, FX: 0.35, R: 0.2 },
    propia: 0.02,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SKOPOR',
    nombre: 'FPV Oportuno / FPV_GloOportuno',
    tipo: 'alternativo',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Moderado',
    inicio: '2015-05-04',
    valorHoy: 13018.772106,
    rentabilidad: 0.049,
    cargas: { K: 0.15, G: 0.25, FX: 0.2, I: 0.5 },
    propia: 0.03,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SKDAPC',
    nombre: 'FPV Commodities / FPV_GloCommodit',
    tipo: 'commodities',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Agresivo',
    inicio: '2014-10-01',
    valorHoy: 9874.551703,
    rentabilidad: 0.034,
    cargas: { K: 0.85, FX: 0.5 },
    propia: 0.03,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SKACP',
    nombre: 'FPV Strategist Acciones Col / FPV_ColAcciones',
    tipo: 'acciones-col',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Agresivo',
    inicio: '2012-01-02',
    valorHoy: 9412.77,
    rentabilidad: 0.04,
    cargas: { C: 0.95 },
    propia: 0.03,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SKDEC2',
    nombre: 'FPV Acciones Ecopetrol / FPV_ColAccEcope',
    tipo: 'acciones-col-unica',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Agresivo',
    inicio: '2012-01-02',
    valorHoy: 7650.120418,
    rentabilidad: 0.022,
    cargas: { C: 0.9 },
    propia: 0.2,
    documento: 'ficha_tecnica',
    emisores: { 'Acciones Colombia': [['Petrolera Ejemplo S.A.', 0.97]] },
    alternativa: true,
  }),
  p({
    id: 'OMBCLM',
    nombre: 'FVP Acciones Grupo Cibest / FVP_GrupoCibest',
    tipo: 'acciones-col-unica',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Agresivo',
    inicio: '2013-04-01',
    valorHoy: 18230.336112,
    rentabilidad: 0.061,
    cargas: { C: 0.8 },
    propia: 0.15,
    documento: 'ficha_tecnica',
    emisores: { 'Acciones Colombia': [['Grupo Financiero Ejemplo S.A.', 0.97]] },
    alternativa: true,
  }),
  p({
    id: 'SKAUSA',
    nombre: 'FPV Acciones USA / FPV_USAAcciones',
    tipo: 'acciones-int',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Agresivo',
    inicio: '2013-06-03',
    valorHoy: 24318.9,
    rentabilidad: -0.015,
    // Ejemplo de caída: Acciones USA baja en el último año (está en Mi ahorro y en Pensión y seguro)
    ultimoAnio: -5.4,
    cargas: { G: 1, FX: 1 },
    propia: 0.03,
    documento: 'ficha_tecnica',
    emisores: {
      'Rv. Internacional': [
        ['Fondo Índice EE. UU. Ejemplo', 0.48],
        ['Fondo Acciones EE. UU. Ejemplo', 0.3],
      ],
    },
    alternativa: true,
  }),
  p({
    id: 'SKAEUR',
    nombre: 'FPV Acciones Europa / FPV_EURAcciones',
    tipo: 'acciones-int',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Agresivo',
    inicio: '2015-02-02',
    valorHoy: 14562.883607,
    rentabilidad: -0.035,
    cargas: { G: 0.9, FX: 1 },
    propia: 0.06,
    documento: 'ficha_tecnica',
    emisores: {
      'Rv. Internacional': [
        ['Fondo Índice Europa Ejemplo', 0.55],
        ['Fondo Acciones Europeas Ejemplo', 0.3],
      ],
    },
    alternativa: true,
  }),
  p({
    id: 'OMACCG',
    nombre: 'FPV Acciones Global / FPV_GloAcciones',
    tipo: 'acciones-int',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Agresivo',
    inicio: '2012-01-02',
    valorHoy: 21430.18,
    rentabilidad: -0.02,
    cargas: { G: 0.95, FX: 1 },
    propia: 0.025,
    documento: 'ficha_tecnica',
    fichaMesAnterior: true,
    emisores: {
      'Rv. Internacional': [
        ['Fondo Global de Acciones Ejemplo', 0.4],
        ['Fondo Índice EE. UU. Ejemplo', 0.25],
        ['Fondo Índice Europa Ejemplo', 0.12],
      ],
    },
    alternativa: true,
  }),
  p({
    id: 'SKACCE',
    nombre: 'FPV Acciones Emergentes / FPV_MEAcciones',
    tipo: 'acciones-int',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Agresivo',
    inicio: '2014-01-02',
    valorHoy: 11387.442519,
    rentabilidad: -0.05,
    cargas: { G: 0.8, FX: 1 },
    propia: 0.09,
    documento: 'ficha_tecnica',
    fichaMesAnterior: true,
    emisores: {
      'Rv. Internacional': [
        ['Fondo Mercados Emergentes Ejemplo', 0.5],
        ['Fondo Índice Asia Ejemplo', 0.25],
      ],
    },
    alternativa: true,
  }),
  p({
    id: 'OMACTE',
    nombre: 'FPV Acciones Nuevas Tecnología / FPV_GloNuevTecs',
    tipo: 'acciones-int',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Agresivo',
    inicio: '2016-03-01',
    valorHoy: 31872.640813,
    rentabilidad: -0.01,
    ultimoAnio: 11.27,
    cargas: { G: 1.25, FX: 1 },
    propia: 0.08,
    documento: 'ficha_tecnica',
    emisores: {
      'Rv. Internacional': [
        ['Fondo Tecnología Global Ejemplo', 0.45],
        ['Fondo Índice Tecnológico Ejemplo', 0.35],
      ],
    },
    alternativa: true,
  }),
  p({
    id: 'SKABIT',
    nombre: 'FVP_Skandia_Bitcoin / FVP_Sk_Bitcoin',
    tipo: 'cripto',
    clasificacion: 'FPV - Abiertos',
    perfil: 'Agresivo',
    inicio: '2024-03-04',
    valorHoy: 16408.229914,
    rentabilidad: 0.24,
    cargas: { B: 1, FX: 1 },
    propia: 0.05,
    documento: null,
    alternativa: true,
  }),
  p({
    id: 'SKDIN2',
    nombre: 'FPV Especial Inmoval / FPV_ColInmoval',
    tipo: 'inmobiliario',
    clasificacion: 'FPV - Especiales',
    perfil: 'Moderado',
    inicio: '2014-04-01',
    valorHoy: 14318.908716,
    rentabilidad: 0.08,
    // Ejemplo de rendimiento negativo: el inmobiliario cae en el último año (Proyecto finca tiene el 75 % aquí)
    ultimoAnio: -9,
    cargas: { I: 1 },
    propia: 0.006,
    documento: 'informe_mensual',
    alternativa: true,
  }),
  p({
    id: 'SKTD6A',
    nombre: 'FVP Especial CAT 6 meses - A / FVP_CAT 6A',
    tipo: 'cat',
    clasificacion: 'FPV - CAT',
    perfil: 'Conservador',
    inicio: '2024-05-02',
    valorHoy: 11102.554615,
    rentabilidad: 0.1,
    cargas: { R: 0.15 },
    propia: 0.006,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'SRF427',
    nombre: 'CAT_Renta_Fija_Abril_2027-II / FVP RF Abr27-II',
    tipo: 'cat',
    clasificacion: 'FPV - CAT',
    perfil: 'Conservador',
    inicio: '2025-04-01',
    valorHoy: 10973.221034,
    rentabilidad: 0.105,
    cargas: { R: 0.45 },
    propia: 0.008,
    documento: 'ficha_tecnica',
    fichaMesAnterior: true,
    alternativa: true,
  }),
  // FICs de Skandia Fiduciaria (ficticios): también se pueden elegir al armar la estrategia (16-dic-2026)
  p({
    id: 'FICEFE',
    nombre: 'FIC Efectivo / FIC_Efectivo',
    tipo: 'liquidez',
    clasificacion: 'FIC - Fiduciaria',
    perfil: 'Conservador',
    inicio: '2013-03-01',
    valorHoy: 18423.661204,
    rentabilidad: 0.07,
    cargas: { R: 0.04 },
    propia: 0.003,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'FICMON',
    nombre: 'FIC Monetario / FIC_Monetario',
    tipo: 'renta-fija-corta',
    clasificacion: 'FIC - Fiduciaria',
    perfil: 'Conservador',
    inicio: '2015-07-01',
    valorHoy: 14102.385517,
    rentabilidad: 0.074,
    cargas: { R: 0.1 },
    propia: 0.005,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  p({
    id: 'FICMPL',
    nombre: 'FIC Multiplazo / FIC_Multiplazo',
    tipo: 'renta-fija',
    clasificacion: 'FIC - Fiduciaria',
    perfil: 'Moderado',
    inicio: '2016-02-01',
    valorHoy: 16877.902341,
    rentabilidad: 0.078,
    cargas: { R: 0.3 },
    propia: 0.009,
    documento: 'ficha_tecnica',
    alternativa: true,
  }),
  // Pensión obligatoria y cesantías de Óscar: no se pueden agregar a la estrategia (su clasificación no es de FPV ni
  // FIC) y solo tienen informe mensual
  p({
    id: 'FPOBMOD',
    nombre: 'Fondo Moderado / FPOB_Moderado',
    tipo: 'obligatoria',
    clasificacion: 'Pensiones obligatorias',
    perfil: 'Moderado',
    inicio: '2012-01-02',
    valorHoy: 72563.104837,
    rentabilidad: 0.038,
    cargas: { R: 0.4, G: 0.3, FX: 0.3, C: 0.1, I: 0.2 },
    propia: 0.012,
    documento: 'informe_mensual',
    alternativa: false,
  }),
  p({
    id: 'FCESLP',
    nombre: 'Cesantías Largo Plazo / FCES_LargoPlazo',
    tipo: 'cesantias',
    clasificacion: 'Cesantías',
    perfil: 'Conservador',
    inicio: '2012-01-02',
    valorHoy: 48210.775421,
    rentabilidad: 0.065,
    cargas: { R: 0.35, G: 0.12, FX: 0.12 },
    propia: 0.008,
    documento: 'informe_mensual',
    alternativa: false,
  }),
];

const POR_ID = new Map(CATALOGO.map((x) => [x.id, x]));
const POR_NOMBRE = new Map(CATALOGO.map((x) => [x.nombre, x]));

/** Un portafolio del catálogo por id (sin importar mayúsculas) */
export const portafolioDe = (id: string): PortafolioCatalogo | undefined =>
  POR_ID.get(id.trim().toUpperCase());

/** Un portafolio del catálogo por su nombre en Contigo */
export const portafolioPorNombre = (nombre: string): PortafolioCatalogo | undefined =>
  POR_NOMBRE.get(nombre);

/** «FPV Acciones USA / FPV_USAAcciones» → «FPV Acciones USA» (el nombre de la lista de portafolios de Monitor) */
export const nombreCorto = (nombre: string): string => nombre.split(' / ')[0].trim();
