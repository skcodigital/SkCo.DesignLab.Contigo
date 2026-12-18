// Plantillas de los informes mensuales ficticios: los portafolios que no tienen ficha técnica (el inmobiliario, la
// pensión obligatoria y las cesantías) traen su informe, con la composición por clase de activo (Renta Fija Local,
// Acciones Internacional…), por moneda y por indicador, los principales emisores como los escribe el informe (en
// mayúsculas, inventados) y la rentabilidad. data/fichas.mock.ts los lee con la serie de valor de unidad.
import { PeriodoFicha } from '../interfaces/ficha-tecnica';
import { TipoPortafolio } from './catalogo.mock';
import { Reparto } from './plantillas-ficha';

export interface PlantillaInforme {
  clases: Reparto;
  monedas: Reparto;
  indicadores: Reparto;
  /** Principales emisores, como los escribe el informe (en mayúsculas), con su % */
  principales: Reparto;
  periodos: readonly PeriodoFicha[];
  /** El renglón de comparación del informe («Promedio Ponderado AFPs»); null si no trae */
  referencia: string | null;
  /** Rentabilidad desde el inicio (el informe la calcula desde mucho antes de la historia simulada) */
  inicioPct: number | null;
  /** Meses de rezago de la rentabilidad frente al corte del informe (las obligatorias van atrasadas) */
  rezago: number;
  /** Nota de la rentabilidad; «{corte}» se cambia por el mes de la rentabilidad («Septiembre 2026») */
  nota: string | null;
  horizonte: string;
  objetivo: string;
  valorMillones: number;
}

/** Plantillas de informe mensual (inmobiliario, pensión obligatoria y cesantías) */
export const PLANTILLAS_INFORME: Partial<Record<TipoPortafolio, PlantillaInforme>> = {
  inmobiliario: {
    clases: [
      ['Alternativos', 78],
      ['Renta Fija Local', 12],
      ['Liquidez', 10],
    ],
    monedas: [
      ['COP', 96.5],
      ['USD', 3.5],
    ],
    indicadores: [
      ['Alternativos', 78],
      ['Liquidez', 10],
      ['Tasa Fija', 7.5],
      ['IBR', 4.5],
    ],
    principales: [
      ['FONDO INMOBILIARIO EJEMPLO', 34.6],
      ['PATRIMONIO AUTONOMO EJEMPLO', 21.3],
      ['BANCO EJEMPLO UNO S.A.', 8.2],
      ['NACION EJEMPLO (TES)', 6.1],
      ['CONSTRUCTORA EJEMPLO S.A.', 4.4],
    ],
    periodos: ['mes', '6m', '1a', '2a'],
    referencia: null,
    inicioPct: null,
    rezago: 0,
    nota: null,
    horizonte: 'Entre 3 y 5 años',
    objetivo:
      'Portafolio ficticio del DesignLab de inversión inmobiliaria: inmuebles para renta en Colombia y renta fija para la liquidez.',
    valorMillones: 412_583.27,
  },
  obligatoria: {
    clases: [
      ['Renta Fija Local', 33.25],
      ['Acciones Internacional', 29.01],
      ['Alternativos', 21.72],
      ['Acciones Local', 12.07],
      ['Renta Fija Internacional', 3.11],
      ['Liquidez', 0.84],
    ],
    monedas: [
      ['COP', 54.45],
      ['USD', 41.09],
      ['OTROS', 3.52],
      ['EUR', 0.94],
    ],
    indicadores: [
      ['Acciones', 42.1],
      ['Tasa Fija', 22.92],
      ['Alternativos', 21.72],
      ['UVR', 11.89],
      ['Liquidez', 0.84],
      ['IPC', 0.53],
    ],
    principales: [
      ['NACION EJEMPLO (TES)', 29.91],
      ['FONDO DE CAPITAL PRIVADO EJEMPLO', 4.27],
      ['GRUPO FINANCIERO EJEMPLO S.A.', 3.81],
      ['FONDO INDICE EMERGENTES EJEMPLO', 3.28],
      ['FONDO INDICE EE. UU. EJEMPLO', 2.86],
      ['COMPAÑIA ELECTRICA EJEMPLO S.A.', 1.72],
    ],
    periodos: ['1a', '5a', 'inicio'],
    referencia: 'Promedio Ponderado AFPs',
    inicioPct: 11.86,
    rezago: 1,
    nota: 'Se calcula la rentabilidad del portafolio desde Julio de 1995. Las rentabilidades son nominales y tienen corte {corte}. Fuente: Superfinanciera',
    horizonte: 'Mayor a 5 años',
    objetivo:
      'Portafolio ficticio del DesignLab de pensión obligatoria con perfil de riesgo moderado.',
    valorMillones: 41_250_330.12,
  },
  cesantias: {
    clases: [
      ['Renta Fija Local', 56],
      ['Acciones Internacional', 17],
      ['Alternativos', 11],
      ['Acciones Local', 8],
      ['Renta Fija Internacional', 5],
      ['Liquidez', 3],
    ],
    monedas: [
      ['COP', 77.4],
      ['USD', 20.6],
      ['OTROS', 2],
    ],
    indicadores: [
      ['Tasa Fija', 31],
      ['Acciones', 25],
      ['UVR', 14],
      ['IPC', 11],
      ['Alternativos', 11],
      ['IBR', 5],
      ['Liquidez', 3],
    ],
    principales: [
      ['NACION EJEMPLO (TES)', 33.4],
      ['BANCO EJEMPLO UNO S.A.', 6.9],
      ['FONDO INDICE EE. UU. EJEMPLO', 4.1],
      ['FINANCIERA EJEMPLO DOS S.A.', 3.6],
      ['GRUPO FINANCIERO EJEMPLO S.A.', 2.2],
    ],
    periodos: ['mes', '6m', '1a', '2a'],
    referencia: null,
    inicioPct: null,
    rezago: 0,
    nota: null,
    horizonte: 'Mayor a 3 años',
    objetivo: 'Portafolio ficticio del DesignLab de cesantías de largo plazo.',
    valorMillones: 6_820_114.5,
  },
};
