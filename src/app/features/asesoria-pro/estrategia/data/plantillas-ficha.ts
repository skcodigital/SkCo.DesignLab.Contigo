// Plantillas de las fichas técnicas ficticias por tipo de portafolio: clases de activo con los nombres que reconoce el
// análisis de la ficha (Deuda Pública, Deuda Privada, Rf. Internacional, Rv. Internacional, Acciones Colombia,
// Alternativos, Liquidez, Derivados), con su calificación, su sector y sus principales emisores (todos inventados:
// «Banco Ejemplo Uno S.A.»…), y los textos de la política de inversión. data/fichas.mock.ts les pone ruido por
// portafolio y las cifras de la unidad. Los informes mensuales están en plantillas-informe.ts.
import { Participacion } from '../interfaces/ficha-tecnica';
import { TipoPortafolio } from './catalogo.mock';

export type Reparto = readonly (readonly [string, number])[];

export interface ClasePlantilla {
  clase: string;
  pct: number;
  calificaciones: Reparto;
  sectores: Reparto;
  /** Principales emisores de la clase: [emisor, fracción de la clase] */
  emisores: Reparto;
}

export interface PlantillaFicha {
  clases: readonly ClasePlantilla[];
  objetivo: string;
  horizonte: string;
  indice: { texto: string; componentes: Participacion[] } | null;
  permanencia: string;
  /** Comisión fija sobre activos administrados, en % */
  comision: number;
}

const DEUDA_PUBLICA = (pct: number): ClasePlantilla => ({
  clase: 'Deuda Pública',
  pct,
  calificaciones: [['Nación', 1]],
  sectores: [['Nación', 1]],
  emisores: [['Nación Ejemplo (TES)', 0.92]],
});

const DEUDA_PRIVADA = (
  pct: number,
  emisores: Reparto = [
    ['Banco Ejemplo Uno S.A.', 0.6],
    ['Financiera Ejemplo Dos S.A.', 0.25],
  ],
): ClasePlantilla => ({
  clase: 'Deuda Privada',
  pct,
  calificaciones: [
    ['coAAA Local', 0.5],
    ['coA-1+ Local', 0.3],
    ['coAA+ Local', 0.2],
  ],
  sectores: [
    ['Financiero Local', 0.75],
    ['Real Local', 0.25],
  ],
  emisores,
});

const LIQUIDEZ = (pct: number): ClasePlantilla => ({
  clase: 'Liquidez',
  pct,
  calificaciones: [['F1 + Local', 1]],
  sectores: [['Financiero Local', 1]],
  emisores: [['Banco Ejemplo Uno S.A.', 0.8]],
});

const LIQUIDEZ_EXTERIOR = (pct: number): ClasePlantilla => ({
  clase: 'Liquidez',
  pct,
  calificaciones: [['F1 + Internacional', 1]],
  sectores: [['Financiero Internacional', 1]],
  emisores: [['Banco Internacional Ejemplo', 0.85]],
});

const RF_INTERNACIONAL = (
  pct: number,
  emisores: Reparto = [
    ['Fondo Global de Bonos Ejemplo', 0.35],
    ['Gobierno Extranjero Ejemplo', 0.25],
  ],
): ClasePlantilla => ({
  clase: 'Rf. Internacional',
  pct,
  calificaciones: [
    ['AA+ Internacional', 0.55],
    ['A Internacional', 0.15],
    ['BB+ Internacional', 0.3],
  ],
  sectores: [
    ['Gobierno Internacional', 0.5],
    ['Financiero Internacional', 0.5],
  ],
  emisores,
});

const RV_INTERNACIONAL = (pct: number): ClasePlantilla => ({
  clase: 'Rv. Internacional',
  pct,
  calificaciones: [['Sin Calificación', 1]],
  sectores: [['Fondo Internacional', 1]],
  emisores: [
    ['Fondo Global de Acciones Ejemplo', 0.4],
    ['Fondo Índice EE. UU. Ejemplo', 0.25],
  ],
});

const ACCIONES_COLOMBIA = (pct: number): ClasePlantilla => ({
  clase: 'Acciones Colombia',
  pct,
  calificaciones: [['Acciones', 1]],
  sectores: [
    ['Real Local', 0.6],
    ['Financiero Local', 0.4],
  ],
  emisores: [
    ['Grupo Financiero Ejemplo S.A.', 0.18],
    ['Petrolera Ejemplo S.A.', 0.15],
    ['Compañía Eléctrica Ejemplo S.A.', 0.11],
    ['Cementera Ejemplo S.A.', 0.08],
  ],
});

const ALTERNATIVOS = (
  pct: number,
  sectores: Reparto = [
    ['Inmobiliario Local', 0.6],
    ['Fondo Internacional', 0.4],
  ],
  emisores: Reparto = [
    ['Fondo Inmobiliario Ejemplo', 0.4],
    ['Fondo de Capital Privado Ejemplo', 0.3],
  ],
): ClasePlantilla => ({
  clase: 'Alternativos',
  pct,
  calificaciones: [['Sin Calificación', 1]],
  sectores,
  emisores,
});

const DERIVADOS = (pct: number): ClasePlantilla => ({
  clase: 'Derivados',
  pct,
  calificaciones: [['VrR 1+ Local', 1]],
  sectores: [['Financiero Local', 1]],
  emisores: [['Banco Ejemplo Tres S.A.', 1]],
});

const indice = (...componentes: [string, number][]): PlantillaFicha['indice'] => ({
  texto: `Índice compuesto por: ${componentes.map(([n, v]) => `${v}% ${n}`).join(', ')}`,
  componentes: componentes.map(([nombre, pct]) => ({ nombre, pct })),
});

const SEGUN_ALTERNATIVA = 'Según alternativa de inversión';

/** Plantillas de ficha técnica (los tipos con informe mensual o sin documento no tienen) */
export const PLANTILLAS_FICHA: Partial<Record<TipoPortafolio, PlantillaFicha>> = {
  liquidez: {
    clases: [
      DEUDA_PRIVADA(45, [
        ['Banco Ejemplo Uno S.A.', 0.65],
        ['Financiera Ejemplo Dos S.A.', 0.2],
      ]),
      LIQUIDEZ(30),
      DEUDA_PUBLICA(25),
    ],
    objetivo:
      'Portafolio ficticio del DesignLab para el manejo de la liquidez, con baja volatilidad y disponibilidad inmediata.',
    horizonte: 'entre 0 y 1 año',
    indice: indice(['IBR Overnight', 70], ['Índice de liquidez ejemplo', 30]),
    permanencia: SEGUN_ALTERNATIVA,
    comision: 1,
  },
  'liquidez-usd': {
    clases: [RF_INTERNACIONAL(72, [['Gobierno Extranjero Ejemplo', 0.7]]), LIQUIDEZ_EXTERIOR(28)],
    objetivo:
      'Portafolio ficticio del DesignLab de liquidez en dólares: letras de corto plazo y depósitos en el exterior, sin cobertura cambiaria.',
    horizonte: 'entre 0 y 1 año',
    indice: indice(['Índice de liquidez en dólares ejemplo', 100]),
    permanencia: SEGUN_ALTERNATIVA,
    comision: 1.5,
  },
  'renta-fija-corta': {
    clases: [
      DEUDA_PRIVADA(55, [
        ['Banco Ejemplo Uno S.A.', 0.55],
        ['Financiera Ejemplo Dos S.A.', 0.2],
      ]),
      DEUDA_PUBLICA(25),
      LIQUIDEZ(15),
      RF_INTERNACIONAL(5),
    ],
    objetivo:
      'Portafolio ficticio del DesignLab de renta fija de corto plazo, para quien busca estabilidad con algo más que la liquidez.',
    horizonte: 'entre 0 y 1 año',
    indice: indice(['IBR Overnight', 50], ['Índice de deuda corporativa corta ejemplo', 50]),
    permanencia: SEGUN_ALTERNATIVA,
    comision: 1.25,
  },
  'renta-fija': {
    clases: [
      DEUDA_PUBLICA(55),
      DEUDA_PRIVADA(33, [
        ['Banco Ejemplo Uno S.A.', 0.35],
        ['Empresa de Energía Ejemplo S.A.', 0.2],
      ]),
      LIQUIDEZ(8),
      DERIVADOS(4),
    ],
    objetivo:
      'Portafolio ficticio del DesignLab de bonos colombianos de mediano y largo plazo, en tasa fija, UVR e IPC.',
    horizonte: 'entre 1 y 3 años',
    indice: null,
    permanencia: '6 meses',
    comision: 1.75,
  },
  'rf-internacional': {
    clases: [RF_INTERNACIONAL(82), LIQUIDEZ_EXTERIOR(12), DERIVADOS(6)],
    objetivo:
      'Portafolio ficticio del DesignLab de bonos del exterior, con cobertura parcial del dólar.',
    horizonte: 'entre 1 y 3 años',
    indice: indice(['Índice de bonos globales ejemplo', 100]),
    permanencia: SEGUN_ALTERNATIVA,
    comision: 2,
  },
  'mixto-conservador': {
    clases: [
      DEUDA_PUBLICA(33),
      DEUDA_PRIVADA(30),
      RF_INTERNACIONAL(12),
      RV_INTERNACIONAL(10),
      LIQUIDEZ(8),
      ACCIONES_COLOMBIA(4),
      DERIVADOS(3),
    ],
    objetivo:
      'Portafolio ficticio del DesignLab balanceado de perfil conservador: sobre todo renta fija, con una parte pequeña en acciones.',
    horizonte: 'entre 1 y 3 años',
    indice: indice(
      ['IBR Overnight', 20],
      ['COLTES', 50],
      ['Índice de acciones ejemplo', 10],
      ['Bonos corporativos ejemplo', 20],
    ),
    permanencia: SEGUN_ALTERNATIVA,
    comision: 1.75,
  },
  'mixto-moderado': {
    clases: [
      DEUDA_PUBLICA(24),
      RV_INTERNACIONAL(22),
      DEUDA_PRIVADA(20),
      RF_INTERNACIONAL(12),
      ALTERNATIVOS(8),
      ACCIONES_COLOMBIA(7),
      LIQUIDEZ(5),
      DERIVADOS(2),
    ],
    objetivo:
      'Portafolio ficticio del DesignLab balanceado de perfil moderado, con renta fija local y acciones del exterior.',
    horizonte: 'entre 3 y 5 años',
    indice: indice(
      ['IBR Overnight', 10],
      ['COLTES', 30],
      ['Índice de acciones ejemplo', 30],
      ['Bonos corporativos ejemplo', 30],
    ),
    permanencia: SEGUN_ALTERNATIVA,
    comision: 2.25,
  },
  'mixto-mayor': {
    clases: [
      RV_INTERNACIONAL(56),
      RF_INTERNACIONAL(18),
      ALTERNATIVOS(10),
      LIQUIDEZ(8),
      DEUDA_PUBLICA(6),
      DERIVADOS(2),
    ],
    objetivo:
      'Portafolio ficticio del DesignLab de mayor riesgo con criterios de sostenibilidad: acciones y bonos del exterior.',
    horizonte: 'mayor a 5 años',
    indice: indice(
      ['Índice de acciones globales sostenibles ejemplo', 70],
      ['Índice de bonos globales ejemplo', 30],
    ),
    permanencia: SEGUN_ALTERNATIVA,
    comision: 2.5,
  },
  alternativo: {
    clases: [
      ALTERNATIVOS(42),
      RV_INTERNACIONAL(22),
      RF_INTERNACIONAL(18),
      LIQUIDEZ(12),
      DEUDA_PUBLICA(6),
    ],
    objetivo:
      'Portafolio ficticio del DesignLab que aprovecha oportunidades en activos alternativos, acciones y bonos.',
    horizonte: 'entre 3 y 5 años',
    indice: null,
    permanencia: SEGUN_ALTERNATIVA,
    comision: 2.5,
  },
  commodities: {
    clases: [
      ALTERNATIVOS(
        84,
        [['Materias Primas Internacional', 1]],
        [
          ['Fondo de Materias Primas Ejemplo', 0.55],
          ['Fondo de Metales Ejemplo', 0.3],
        ],
      ),
      LIQUIDEZ(10),
      DERIVADOS(6),
    ],
    objetivo:
      'Portafolio ficticio del DesignLab expuesto a materias primas (energía, metales y agrícolas) por medio de fondos del exterior.',
    horizonte: 'mayor a 5 años',
    indice: indice(['Índice de materias primas ejemplo', 100]),
    permanencia: SEGUN_ALTERNATIVA,
    comision: 2.75,
  },
  'acciones-col': {
    clases: [ACCIONES_COLOMBIA(88), LIQUIDEZ(8), DEUDA_PUBLICA(4)],
    objetivo: 'Portafolio ficticio del DesignLab de acciones de empresas colombianas.',
    horizonte: 'mayor a 5 años',
    indice: indice(['Índice de acciones colombianas ejemplo', 100]),
    permanencia: SEGUN_ALTERNATIVA,
    comision: 2.5,
  },
  'acciones-col-unica': {
    clases: [ACCIONES_COLOMBIA(96), LIQUIDEZ(4)],
    objetivo:
      'Portafolio ficticio del DesignLab invertido en la acción de una sola compañía colombiana.',
    horizonte: 'mayor a 5 años',
    indice: null,
    permanencia: SEGUN_ALTERNATIVA,
    comision: 2.5,
  },
  'acciones-int': {
    clases: [RV_INTERNACIONAL(90), LIQUIDEZ(6), DERIVADOS(4)],
    objetivo:
      'Portafolio ficticio del DesignLab de acciones del exterior por medio de fondos y ETF, sin cobertura cambiaria.',
    horizonte: 'mayor a 5 años',
    indice: indice(['Índice de acciones globales ejemplo', 100]),
    permanencia: SEGUN_ALTERNATIVA,
    comision: 2.75,
  },
  cat: {
    clases: [
      DEUDA_PRIVADA(70, [
        ['Banco Ejemplo Uno S.A.', 0.4],
        ['Financiera Ejemplo Dos S.A.', 0.3],
        ['Banco Ejemplo Tres S.A.', 0.2],
      ]),
      DEUDA_PUBLICA(25),
      LIQUIDEZ(5),
    ],
    objetivo:
      'Certificado a término ficticio del DesignLab: renta fija que se mantiene hasta su vencimiento.',
    horizonte: 'entre 0 y 1 año',
    indice: null,
    permanencia: 'Hasta el vencimiento',
    comision: 1,
  },
};
