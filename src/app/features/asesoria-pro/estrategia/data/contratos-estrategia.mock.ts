// Los contratos de Óscar para el journey, como los entrega Contigo: los cuatro del Fondo Voluntario de
// Pensión del acompañamiento al retirar (`asesoria-pro/data/contratos.mock.ts`: número, nombre, programa, saldo y los
// portafolios con su saldo) y, de contexto, su pensión obligatoria y sus cesantías (suman los $293.743.152 de «Pensiones
// y Cesantías» de la ficha), que se ven pero no se marcan. Cada contrato dice además cómo llegó a su saldo de hoy: la
// primera compra de cada portafolio, los aportes y retiros del contrato y su aporte programado (data/puntos.ts arma con
// eso la historia de cada portafolio) y la marca de venta de Contigo de cada portafolio (la de los contratos del
// acompañamiento). Fechas, perfiles y movimientos son inventados.
import { CONTRATOS } from '../../data/contratos.mock';
import { ContratoContigo } from '../interfaces/contigo';
import { Seccion } from '../interfaces/seccion';
import { sumarMeses } from './calendario';
import { portafolioPorNombre } from './catalogo.mock';

export interface MovimientoContrato {
  fecha: string;
  /** Aporte positivo, retiro negativo (en pesos, para todo el contrato) */
  monto: number;
}

export interface ContratoEstrategia {
  numero: string;
  /** Asesor que tiene asignado el contrato: un cliente puede tener más de un asesor */
  asesor: string;
  producto: string;
  plan: string | null;
  nombre: string | null;
  programa: string | null;
  /** Perfil declarado (MFUND-Detail); null fuera de pensión voluntaria */
  perfil: string | null;
  saldo: number;
  desdeApertura: NonNullable<ContratoContigo['desdeApertura']>;
  /** Objetivo, horizonte y tolerancia registrados (perfil por contrato) */
  objetivo: string | null;
  horizonte: string | null;
  tolerancia: string | null;
  /**
   * Cada portafolio con su saldo de hoy, su primera compra y la marca de venta de Contigo de hoy (`disponible`: true,
   * se pueden vender sus unidades; false, cerrado; null o ausente, sin marca)
   */
  posiciones: readonly {
    fondo: string;
    saldo: number;
    primeraCompra: string;
    disponible?: boolean | null;
  }[];
  /** Aportes y retiros del contrato: se reparten entre los portafolios que ya tenía, según su saldo de hoy */
  movimientos: readonly MovimientoContrato[];
  /** Aporte mensual programado, repartido igual */
  programado: { monto: number; dia: number; desde: string } | null;
}

/** El asesor que usa el laboratorio (Juan Alberto Rodríguez, como en el resto de Contigo) */
export const ASESOR_DEL_LAB = 'Juan Alberto Rodríguez González';
/** Otro asesor del mismo cliente (ficticio) */
const OTRO_ASESOR = 'Camila Torres Restrepo';

interface Complemento {
  plan: string;
  perfil: string;
  objetivo: string | null;
  horizonte: string | null;
  tolerancia: string | null;
  apertura: string;
  tirDesdeApertura: number;
  compras: Readonly<Record<string, string>>;
  movimientos: readonly MovimientoContrato[];
  programado: ContratoEstrategia['programado'];
}

/** Lo que el journey necesita de cada contrato de `CONTRATOS` y no está allí */
const COMPLEMENTOS: Readonly<Record<string, Complemento>> = {
  ahorro: {
    plan: 'SKUP',
    perfil: 'MODERADO',
    objetivo: 'Ahorro',
    horizonte: 'Largo plazo',
    tolerancia: 'Media',
    apertura: '2006-03-16',
    tirDesdeApertura: 10.42,
    compras: {
      SKTEMP: '2016-03-15',
      SKPRO2: '2016-03-15',
      SKAUSA: '2017-03-15',
      OMACTE: '2018-03-15',
    },
    movimientos: [
      { fecha: '2017-03-15', monto: 14_320_000 },
      { fecha: '2018-03-15', monto: 41_323_715 },
      { fecha: '2019-09-10', monto: -60_000_000 },
      { fecha: '2020-03-16', monto: 24_497_456 },
      { fecha: '2022-06-14', monto: -80_000_000 },
      { fecha: '2024-03-15', monto: 49_581_475 },
      { fecha: '2025-08-20', monto: -45_000_000 },
      { fecha: '2026-06-19', monto: -12_500_000 },
    ],
    programado: { monto: 1_500_000, dia: 5, desde: '2024-01-05' },
  },
  pension: {
    plan: 'SKCS',
    perfil: 'MODERADO',
    objetivo: 'Retiro',
    horizonte: 'Largo plazo',
    tolerancia: 'Media',
    apertura: '2019-12-04',
    tirDesdeApertura: 9.18,
    compras: {
      SKTEMP: '2019-12-04',
      SKPRO2: '2019-12-04',
      SKAUSA: '2021-03-15',
      OMACTE: '2022-03-15',
      OMACCG: '2022-03-15',
      SKDIN2: '2023-03-15',
    },
    movimientos: [
      { fecha: '2021-03-15', monto: 14_335_735 },
      { fecha: '2022-03-15', monto: 48_773_899 },
      { fecha: '2023-03-15', monto: 75_257_146 },
      { fecha: '2024-03-15', monto: 1_073_253 },
      { fecha: '2025-03-17', monto: 891_591 },
      { fecha: '2026-03-16', monto: 699_296 },
    ],
    programado: { monto: 500_000, dia: 10, desde: '2023-04-10' },
  },
  finca: {
    plan: 'SKUP',
    perfil: 'CONSERVADOR',
    objetivo: 'Proyecto',
    horizonte: 'Mediano plazo',
    tolerancia: 'Baja',
    apertura: '2009-10-06',
    tirDesdeApertura: 8.05,
    compras: { SKDIN2: '2015-03-16', SKTEMP: '2015-03-16' },
    movimientos: [
      { fecha: '2016-03-15', monto: 13_362_956 },
      { fecha: '2018-11-20', monto: -40_000_000 },
      { fecha: '2021-07-13', monto: -35_000_000 },
      { fecha: '2026-02-10', monto: -17_750_189 },
    ],
    programado: null,
  },
  cuarto: {
    plan: 'SKMF',
    perfil: 'MODERADO',
    objetivo: null,
    horizonte: null,
    tolerancia: null,
    apertura: '2017-08-09',
    tirDesdeApertura: 9.37,
    compras: { OMACCG: '2017-08-09', SKPRO2: '2019-03-15', SKTEMP: '2022-03-15' },
    movimientos: [
      { fecha: '2019-03-15', monto: 25_500_000 },
      { fecha: '2022-03-15', monto: 24_000_000 },
      { fecha: '2023-05-16', monto: -25_000_000 },
    ],
    programado: { monto: 800_000, dia: 15, desde: '2025-09-15' },
  },
};

const SIN_APERTURA = { ganancia: null, capital: null, tirPct: null, consolidadaPct: null } as const;

/** Los del Fondo Voluntario de Pensión, a partir de los contratos del acompañamiento al retirar */
const VOLUNTARIOS: readonly ContratoEstrategia[] = CONTRATOS.flatMap((c): ContratoEstrategia[] => {
  const x = COMPLEMENTOS[c.id];
  if (!x) return [];
  return [
    {
      numero: c.num,
      asesor: ASESOR_DEL_LAB,
      producto: 'MFUND',
      plan: x.plan,
      nombre: c.nom || null,
      programa: c.prod,
      perfil: x.perfil,
      saldo: c.saldo,
      desdeApertura: {
        ganancia: c.rendSaldo,
        capital: c.saldo - c.rendSaldo,
        tirPct: x.tirDesdeApertura,
        consolidadaPct: null,
        apertura: x.apertura,
      },
      objetivo: x.objetivo,
      horizonte: x.horizonte,
      tolerancia: x.tolerancia,
      posiciones: c.port.flatMap((pt) => {
        const fondo = portafolioPorNombre(pt.nombre);
        return fondo
          ? [
              {
                fondo: fondo.id,
                saldo: pt.saldo,
                primeraCompra: x.compras[fondo.id] ?? x.apertura,
                disponible: pt.disponible ?? null,
              },
            ]
          : [];
      }),
      movimientos: x.movimientos,
      programado: x.programado,
    },
  ];
});

/** Consignaciones anuales de cesantías (14 de febrero) de 2015 a 2026 */
const CONSIGNACIONES: readonly MovimientoContrato[] = Array.from({ length: 12 }, (_, i) => ({
  fecha: sumarMeses('2015-02-14', 12 * i),
  monto: Math.round(2_600_000 * 1.06 ** i),
}));

/** Pensión obligatoria y cesantías de Óscar: de contexto (se ven, no se marcan) */
const CONTEXTO: readonly ContratoEstrategia[] = [
  {
    numero: '100004318842',
    asesor: ASESOR_DEL_LAB,
    producto: 'FPOB',
    plan: null,
    nombre: null,
    programa: null,
    perfil: null,
    saldo: 268_415_906,
    desdeApertura: SIN_APERTURA,
    objetivo: null,
    horizonte: null,
    tolerancia: null,
    posiciones: [{ fondo: 'FPOBMOD', saldo: 268_415_906, primeraCompra: '2012-01-02' }],
    movimientos: [],
    programado: { monto: 1_450_000, dia: 10, desde: '2012-02-10' },
  },
  {
    numero: '100003522907',
    // Ejemplo de la regla: las cesantías las atiende otro asesor, así que este asesor no las ve
    asesor: OTRO_ASESOR,
    producto: 'FCES',
    plan: null,
    nombre: null,
    programa: null,
    perfil: null,
    saldo: 25_327_246,
    desdeApertura: SIN_APERTURA,
    objetivo: null,
    horizonte: null,
    tolerancia: null,
    posiciones: [{ fondo: 'FCESLP', saldo: 25_327_246, primeraCompra: '2014-02-14' }],
    movimientos: [
      ...CONSIGNACIONES,
      { fecha: '2019-08-12', monto: -6_000_000 },
      { fecha: '2023-01-20', monto: -9_500_000 },
    ],
    programado: null,
  },
];

/** Todos los contratos de Óscar, de cualquier asesor, en el orden de Contigo */
const TODOS: readonly ContratoEstrategia[] = [...VOLUNTARIOS, ...CONTEXTO];

/**
 * Regla (confirmada con back): el asesor solo ve la información de los productos que tiene asignados. Un cliente puede
 * tener más de un asesor; los contratos de otro no llegan al journey (ni su saldo ni sus portafolios).
 */
export const CONTRATOS_ESTRATEGIA: readonly ContratoEstrategia[] = TODOS.filter((c) => c.asesor === ASESOR_DEL_LAB);

export const contratoEstrategia = (numero: string): ContratoEstrategia | undefined =>
  CONTRATOS_ESTRATEGIA.find((c) => c.numero === numero);

/** Los contratos que ve el asesor (pensión voluntaria con programa, perfil y desde la apertura) */
export function contratosFicticios(): Seccion<ContratoContigo[]> {
  return {
    estado: 'ok',
    datos: CONTRATOS_ESTRATEGIA.map((c) => ({
      numero: c.numero,
      producto: c.producto,
      plan: c.plan,
      saldo: c.saldo,
      nombre: c.nombre,
      programa: c.programa,
      perfil: c.perfil,
      desdeApertura: { ...c.desdeApertura },
    })),
  };
}
