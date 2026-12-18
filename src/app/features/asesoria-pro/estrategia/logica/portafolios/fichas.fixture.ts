// Solo para pruebas: fichas técnicas e informe mensual ya leídos. Son la lectura que hace Wealth Navigator de sus
// fixtures de texto (fichas.fixture e informes.fixture, con leerFicha y leerInformeMensual), con los emisores y los
// fondos del índice cambiados por nombres inventados. El DesignLab no lee PDF: las fichas llegan ya leídas.
import type { FichaTecnica } from '../../interfaces/ficha-tecnica';

/** Ficha técnica de un portafolio mixto (renta fija, renta variable y alternativos) */
export const FICHA_MIXTA: FichaTecnica = {
  nombre: 'FVP STRATEGIST MODERADO',
  corte: '2026-10-31',
  inicioOperaciones: '2005-10-20',
  vencimiento: null,
  valorMillones: 666728.83,
  participes: 28216,
  plazoPermanencia: 'Según Alternativa de Inversión',
  calificacion: null,
  objetivo:
    'El objetivo de inversión del Portafolio es el crecimiento del capital de forma moderada, mediante la inversión en acciones y bonos.',
  estrategia:
    'Para lograr el objetivo del portafolio se realizaran inversiones principalmente en renta fija hasta un 90%, renta variable un 30% y depósitos a la vista hasta un 15%.',
  horizonte: 'entre 3 y 5 años',
  indiceReferencia: {
    texto:
      'Indice compuesto por: 5% IBR Overnight, 9% Dprivada Tasa Fija 2Y-5Y (interno), 14% COLTES, 14% ETF Acciones Globales Ejemplo, 12% Alternativos, 15% Descobertura dólar (TRM)',
    componentes: [
      {
        nombre: 'IBR Overnight',
        pct: 5,
      },
      {
        nombre: 'Dprivada Tasa Fija 2Y-5Y (interno)',
        pct: 9,
      },
      {
        nombre: 'COLTES',
        pct: 14,
      },
      {
        nombre: 'ETF Acciones Globales Ejemplo',
        pct: 14,
      },
      {
        nombre: 'Alternativos',
        pct: 12,
      },
      {
        nombre: 'Descobertura dólar (TRM)',
        pct: 15,
      },
    ],
  },
  costos: {
    comisionPct: 3,
    remuneracionPct: 0.252,
    gastosPct: 0.001,
    totalesPct: 0.253,
    ejemplo: {
      inicial: 1000000,
      rendimientos: 81228,
      gastos: 31644,
      final: 1049583,
    },
  },
  rentabilidad: [
    {
      periodo: 'mes',
      portafolio: -7.45,
      benchmark: -12.01,
    },
    {
      periodo: 'trimestre',
      portafolio: 1.45,
      benchmark: 0.18,
    },
    {
      periodo: '1a',
      portafolio: 4.96,
      benchmark: 3.4,
    },
    {
      periodo: '5a',
      portafolio: 5.61,
      benchmark: 6.42,
    },
    {
      periodo: 'ytd',
      portafolio: 8.04,
      benchmark: 5.93,
    },
  ],
  volatilidad: [
    {
      periodo: 'mes',
      portafolio: 2.74,
      benchmark: 3.6,
    },
    {
      periodo: 'trimestre',
      portafolio: 5.85,
      benchmark: 4.18,
    },
    {
      periodo: '1a',
      portafolio: 5.74,
      benchmark: 4.45,
    },
    {
      periodo: '5a',
      portafolio: 5.33,
      benchmark: 4.41,
    },
    {
      periodo: 'ytd',
      portafolio: 5.94,
      benchmark: 4.58,
    },
  ],
  clases: [
    {
      nombre: 'Deuda Pública',
      pct: 28.91,
    },
    {
      nombre: 'Deuda Privada',
      pct: 26.9,
    },
    {
      nombre: 'Rv. Internacional',
      pct: 13.58,
    },
    {
      nombre: 'Alternativos',
      pct: 12.24,
    },
    {
      nombre: 'Acciones Colombia',
      pct: 6.54,
    },
    {
      nombre: 'Rf. Internacional',
      pct: 5.14,
    },
    {
      nombre: 'Derivados',
      pct: 3.85,
    },
    {
      nombre: 'Liquidez',
      pct: 2.85,
    },
  ],
  calificaciones: [
    {
      nombre: 'Nación',
      pct: 28.91,
    },
    {
      nombre: 'Sin Calificación',
      pct: 26.76,
    },
    {
      nombre: 'coAAA Local',
      pct: 12.85,
    },
    {
      nombre: 'coA-1+ Local',
      pct: 7.9,
    },
    {
      nombre: 'AAA Local',
      pct: 5.6,
    },
    {
      nombre: 'BB+ Internacional',
      pct: 3.38,
    },
    {
      nombre: 'F1 + Local',
      pct: 2.8,
    },
    {
      nombre: 'F1 Local',
      pct: 2.79,
    },
    {
      nombre: 'Acciones',
      pct: 2.57,
    },
    {
      nombre: 'VrR 1+ Local',
      pct: 1.99,
    },
    {
      nombre: 'AA+ Internacional',
      pct: 1.76,
    },
    {
      nombre: 'coAA+ Local',
      pct: 1.49,
    },
    {
      nombre: 'F1 Internacional',
      pct: 1.03,
    },
    {
      nombre: 'CCC Local',
      pct: 0.16,
    },
  ],
  sectores: [
    {
      nombre: 'Nación',
      pct: 28.91,
    },
    {
      nombre: 'Financiero Local',
      pct: 27.21,
    },
    {
      nombre: 'Fondo Internacional',
      pct: 21.16,
    },
    {
      nombre: 'Real Local',
      pct: 7.8,
    },
    {
      nombre: 'Fondo Local',
      pct: 3.97,
    },
    {
      nombre: 'Inmobiliario Local',
      pct: 3.97,
    },
    {
      nombre: 'Cuasisoberano',
      pct: 2.62,
    },
    {
      nombre: 'Gobierno Extranjero',
      pct: 1.76,
    },
    {
      nombre: 'Financiero Internacional',
      pct: 1.54,
    },
    {
      nombre: 'Inmobiliario Extranjero',
      pct: 1.02,
    },
    {
      nombre: 'Emisor Extranjero',
      pct: 0.04,
    },
  ],
  principales: [
    {
      emisor: 'Tesoro Nacional Ejemplo',
      tipo: 'Deuda Pública',
      sector: 'Nación',
      pct: 28.91,
    },
    {
      emisor: 'Fondo Acciones Globales Ejemplo',
      tipo: 'Rv. Internacional',
      sector: 'Fondo Internacional',
      pct: 7.35,
    },
    {
      emisor: 'Banco Ejemplo Dos S.A.',
      tipo: 'Deuda Privada',
      sector: 'Financiero Local',
      pct: 6.41,
    },
    {
      emisor: 'Fic Cerrado Acciones Colombia Ejemplo',
      tipo: 'Acciones Colombia',
      sector: 'Fondo Local',
      pct: 3.85,
    },
    {
      emisor: 'Banco Ejemplo Uno S.A.',
      tipo: 'Derivados',
      sector: 'Financiero Local',
      pct: 3.14,
    },
    {
      emisor: 'Grupo Alimentos Ejemplo S.A.',
      tipo: 'Rf. Internacional',
      sector: 'Real Local',
      pct: 2.88,
    },
    {
      emisor: 'Inmobiliaria Ejemplo',
      tipo: 'Alternativos',
      sector: 'Inmobiliario Local',
      pct: 2.79,
    },
    {
      emisor: 'Banco Ejemplo Tres S.A.',
      tipo: 'Deuda Privada',
      sector: 'Financiero Local',
      pct: 2.63,
    },
    {
      emisor: 'Financiera De Desarrollo Ejemplo',
      tipo: 'Deuda Privada',
      sector: 'Financiero Local',
      pct: 2.29,
    },
    {
      emisor: 'Banco Ejemplo Cuatro S A',
      tipo: 'Deuda Privada',
      sector: 'Financiero Local',
      pct: 2.11,
    },
  ],
  avisos: [],
};

/** Ficha técnica de un portafolio de renta fija a plazo, sin índice de referencia */
export const FICHA_PLAZO: FichaTecnica = {
  nombre: 'FVP Especial C.A.T. 6 meses – A',
  corte: '2026-10-31',
  inicioOperaciones: '2023-02-15',
  vencimiento: null,
  valorMillones: 119927.14,
  participes: 1278,
  plazoPermanencia: '6 meses',
  calificacion: null,
  objetivo: 'El objetivo del Portafolio es el crecimiento del capital en pesos.',
  estrategia: 'Para lograr el objetivo del portafolio invertirá en renta fija hasta en un 100%.',
  horizonte: 'entre 0 y 1 año',
  indiceReferencia: null,
  costos: {
    comisionPct: 2,
    remuneracionPct: 0.179,
    gastosPct: -0.009,
    totalesPct: 0.17,
    ejemplo: {
      inicial: 1000000,
      rendimientos: 113163,
      gastos: 21967,
      final: 1091195,
    },
  },
  rentabilidad: [
    {
      periodo: 'mes',
      portafolio: 10.68,
      benchmark: null,
    },
    {
      periodo: 'trimestre',
      portafolio: 9.98,
      benchmark: null,
    },
    {
      periodo: '1a',
      portafolio: 9.12,
      benchmark: null,
    },
    {
      periodo: '5a',
      portafolio: null,
      benchmark: null,
    },
    {
      periodo: 'ytd',
      portafolio: 9.76,
      benchmark: null,
    },
  ],
  volatilidad: [
    {
      periodo: 'mes',
      portafolio: 0.39,
      benchmark: null,
    },
    {
      periodo: 'trimestre',
      portafolio: 0.48,
      benchmark: null,
    },
    {
      periodo: '1a',
      portafolio: 0.34,
      benchmark: null,
    },
    {
      periodo: '5a',
      portafolio: null,
      benchmark: null,
    },
    {
      periodo: 'ytd',
      portafolio: 0.35,
      benchmark: null,
    },
  ],
  clases: [
    {
      nombre: 'Rf. Internacional',
      pct: 53.91,
    },
    {
      nombre: 'Deuda Privada',
      pct: 46.2,
    },
    {
      nombre: 'Derivados',
      pct: -0.61,
    },
    {
      nombre: 'Liquidez',
      pct: 0.5,
    },
  ],
  calificaciones: [
    {
      nombre: 'coA-1+ Local',
      pct: 46.11,
    },
    {
      nombre: 'F1 Internacional',
      pct: 41.14,
    },
    {
      nombre: 'BB+ Internacional',
      pct: 12.77,
    },
    {
      nombre: 'F1 + Local',
      pct: -0.51,
    },
    {
      nombre: 'VrR 1+ Local',
      pct: 0.5,
    },
    {
      nombre: 'Nación',
      pct: 0.01,
      menor: true,
    },
  ],
  sectores: [
    {
      nombre: 'Financiero Internacional',
      pct: 53.91,
    },
    {
      nombre: 'Financiero Local',
      pct: 46.09,
    },
  ],
  principales: [
    {
      emisor: 'Banco Ejemplo Uno S.A.',
      tipo: 'Deuda Privada',
      sector: 'Financiero Local',
      pct: 46.2,
    },
    {
      emisor: 'Banco Ejemplo Exterior Sa Espana',
      tipo: 'Rf. Internacional',
      sector: 'Financiero Internacional',
      pct: 41.14,
    },
    {
      emisor: 'Banco Ejemplo Uno Panama',
      tipo: 'Rf. Internacional',
      sector: 'Financiero Internacional',
      pct: 12.77,
    },
    {
      emisor: 'Banco Ejemplo Exterior',
      tipo: 'Derivados',
      sector: 'Financiero Local',
      pct: -0.51,
    },
    {
      emisor: 'Banco Ejemplo Cinco S.A.',
      tipo: 'Liquidez',
      sector: 'Financiero Local',
      pct: 0.5,
    },
    {
      emisor: 'Banco Ejemplo Uno S.A.',
      tipo: 'Derivados',
      sector: 'Financiero Local',
      pct: -0.1,
    },
    {
      emisor: 'Banco Central Ejemplo',
      tipo: 'Liquidez',
      sector: 'Financiero Local',
      pct: 0.01,
      menor: true,
    },
  ],
  avisos: [],
};

/** Informe mensual de un fondo de pensiones obligatorias (sin ficha técnica) */
export const INFORME_OBLIGATORIO: FichaTecnica = {
  nombre: null,
  corte: '2026-10-31',
  inicioOperaciones: null,
  vencimiento: null,
  valorMillones: 12444416.69,
  participes: null,
  plazoPermanencia: null,
  calificacion: null,
  objetivo:
    'Skandia Fondo de Pensiones Obligatorias Moderado busca la preservación y el crecimiento del capital de los afiliados de forma moderada. Este fondo está dirigido a los afiliados que estén entre 15 y 5 años de su edad de retiro. Su horizonte de inversión es de 10 años y su perfil de riesgo es considerado moderado.',
  estrategia: null,
  horizonte: 'Entre 3 y 5 años',
  indiceReferencia: {
    texto: 'Promedio Ponderado AFPs',
    componentes: [],
  },
  costos: {
    comisionPct: null,
    remuneracionPct: null,
    gastosPct: null,
    totalesPct: null,
    ejemplo: null,
  },
  rentabilidad: [
    {
      periodo: '1a',
      portafolio: 9.29,
      benchmark: 9.25,
    },
    {
      periodo: '5a',
      portafolio: 7.94,
      benchmark: 8.19,
    },
    {
      periodo: 'inicio',
      portafolio: 14.27,
      benchmark: 13.96,
    },
  ],
  volatilidad: [],
  clases: [
    {
      nombre: 'Renta Fija Local',
      pct: 32.13,
    },
    {
      nombre: 'Acciones Internacional',
      pct: 29.01,
    },
    {
      nombre: 'Alternativos',
      pct: 21.72,
    },
    {
      nombre: 'Acciones Local',
      pct: 12.07,
    },
    {
      nombre: 'Renta Fija Internacional',
      pct: 3.11,
    },
    {
      nombre: 'Liquidez',
      pct: 0.84,
    },
  ],
  calificaciones: [],
  sectores: [],
  principales: [
    {
      emisor: 'TESORO NACIONAL EJEMPLO',
      tipo: null,
      sector: null,
      pct: 29.91,
    },
    {
      emisor: 'FONDO ALTERNATIVO EJEMPLO MASTER LP',
      tipo: null,
      sector: null,
      pct: 4.27,
    },
    {
      emisor: 'GRUPO FINANCIERO EJEMPLO S A',
      tipo: null,
      sector: null,
      pct: 3.81,
    },
    {
      emisor: 'FCPE ALTERNATIVO EJEMPLO IV',
      tipo: null,
      sector: null,
      pct: 3.75,
    },
    {
      emisor: 'ETF EMERGENTES EJEMPLO UCITS',
      tipo: null,
      sector: null,
      pct: 3.28,
    },
    {
      emisor: 'ETF ACCIONES EE. UU. EJEMPLO',
      tipo: null,
      sector: null,
      pct: 2.86,
    },
    {
      emisor: 'ETF EMERGENTES EJEMPLO DOS',
      tipo: null,
      sector: null,
      pct: 2.69,
    },
    {
      emisor: 'FIC CER ACCIONES COLOMBIA EJEMPLO',
      tipo: null,
      sector: null,
      pct: 2.04,
    },
    {
      emisor: 'ENERGIA EJEMPLO S.A.',
      tipo: null,
      sector: null,
      pct: 1.72,
    },
    {
      emisor: 'GRUPO DE INVERS. EJEMPLO',
      tipo: null,
      sector: null,
      pct: 1.64,
    },
  ],
  avisos: [],
  tipoDocumento: 'informe_mensual',
  monedas: [
    {
      nombre: 'COP',
      pct: 54.39,
    },
    {
      nombre: 'USD',
      pct: 41.09,
    },
    {
      nombre: 'OTROS',
      pct: 3.52,
    },
    {
      nombre: 'EUR',
      pct: 0.94,
    },
  ],
  indicadores: [
    {
      nombre: 'Acciones',
      pct: 42.1,
    },
    {
      nombre: 'Tasa Fija',
      pct: 22.82,
    },
    {
      nombre: 'Alternativos',
      pct: 21.72,
    },
    {
      nombre: 'UVR',
      pct: 11.89,
    },
    {
      nombre: 'Liquidez',
      pct: 0.84,
    },
    {
      nombre: 'IPC',
      pct: 0.53,
    },
  ],
  notaRentabilidad:
    'Se calcula la rentabilidad del portafolio desde Julio de 1995. Las rentabilidades son nominales y tienen corte Agosto 2026. Fuente: Superfinanciera',
};

/** Lo que queda de una ficha sin ninguna tabla reconocible (leerFicha(["nada"]) en WN) */
export const FICHA_VACIA: FichaTecnica = {
  nombre: null,
  corte: null,
  inicioOperaciones: null,
  vencimiento: null,
  valorMillones: null,
  participes: null,
  plazoPermanencia: null,
  calificacion: null,
  objetivo: null,
  estrategia: null,
  horizonte: null,
  indiceReferencia: null,
  costos: {
    comisionPct: null,
    remuneracionPct: null,
    gastosPct: null,
    totalesPct: null,
    ejemplo: null,
  },
  rentabilidad: [],
  volatilidad: [],
  clases: [],
  calificaciones: [],
  sectores: [],
  principales: [],
  avisos: [
    'No se encontraron las clases de activo.',
    'No se encontró la calificación de las inversiones.',
    'No se encontró el sector económico.',
    'No se encontró la rentabilidad histórica.',
    'No se encontró la volatilidad histórica.',
    'No se encontraron las principales inversiones.',
  ],
};
