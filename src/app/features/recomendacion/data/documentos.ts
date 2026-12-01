// Tipos de identificación, instancias de los productos renovables (CAT) y documentos públicos de los productos
// (prospectos y reglamentos publicados en el sitio de Skandia). Valores de producción.

/** Opciones del select «Tipo de identificación» (la persona jurídica es «NIT») */
export const TIPOS_IDENTIFICACION: readonly string[] = [
  'C.C.',
  'C.E.',
  'Carnet Minist Relac Exter',
  'NIT',
  'Pasaporte',
  'Registro civil',
  'Tarjeta de identidad',
  'Permiso por protección temporal',
];

/** Código corto del tipo de documento (como lo entrega Contigo) → opción del select */
export const TIPO_DOC_OPCION: Readonly<Record<string, string>> = {
  C: 'C.C.',
  E: 'C.E.',
  L: 'Carnet Minist Relac Exter',
  M: 'NIT',
  N: 'NIT',
  P: 'Pasaporte',
  R: 'Registro civil',
  T: 'Tarjeta de identidad',
  V: 'Permiso por protección temporal',
};

/** Instancia específica de un producto renovable: el asesor la elige en «Nombre específico» */
export interface OpcionCat {
  label: string;
  idFund: string;
}

/** Instancias de «Especial Skandia CAT 6 meses» */
export const OPCIONES_CAT_6: readonly OpcionCat[] = ['A', 'B', 'C', 'D', 'E', 'F'].map((l) => ({
  label: `FVP Especial CAT 6 meses - ${l}`,
  idFund: `SKTD6${l}`,
}));

/** Instancias de «Especial Skandia CAT 12 meses» (los nombres son los del catálogo de fondos, tal cual) */
export const OPCIONES_CAT_12: readonly OpcionCat[] = [
  { label: 'FVP Especial CAT 12 meses - A', idFund: 'SKT12A' },
  { label: 'FVP Especial CAT 12 meses - B', idFund: 'SKT12B' },
  { label: 'FVP Especial CAT 12 meses - C', idFund: 'SKT12C' },
  { label: 'FVP Especial CAT 12 meses - D', idFund: 'SKT12D' },
  { label: 'FVP Especial CAT 12 meses - E', idFund: 'SKT12E' },
  { label: 'FVP Especial CAT 12 meses - F', idFund: 'SKT12F' },
  { label: 'FVP Especial CAT 12 meses - G', idFund: 'SKT12G' },
  { label: 'FVP Especial CAT12 mesesH', idFund: 'SKT12H' },
  { label: 'FVP Especial CAT12I', idFund: 'SKT12I' },
  { label: 'FVP_Especial CAT12mesesJ', idFund: 'SKT12J' },
  { label: 'FVP_Especial CAT12mesesK', idFund: 'SKT12K' },
  { label: 'FVP_Especial CAT 12mesesL', idFund: 'SKT12L' },
];

/** Instancias de «FIC Cerrado Skandia CAT» */
export const OPCIONES_FIC_CAT: readonly OpcionCat[] = [
  { label: 'FIC CERRADO SKANDIA CAT XIV', idFund: 'FO1401' },
  { label: 'FIC CERRADO SKANDIA CAT XV', idFund: 'FO1501' },
  { label: 'FIC CERRADO SKANDIA CAT XVI', idFund: 'FO1601' },
  { label: 'FIC CERRADO SKANDIA CAT XVII', idFund: 'FO1701' },
  { label: 'FIC CERRADO SKANDIA CAT IX', idFund: 'FO1801' },
  { label: 'FIC CERRADO SKANDIA CAT XI', idFund: 'FO1850' },
  { label: 'FIC CERRADO SKANDIA CAT XII', idFund: 'FO1860' },
  { label: 'FIC CERRADO SKANDIA CAT XIX', idFund: 'FO1901' },
  { label: 'FIC CERRADO SKANDIA CAT XX', idFund: 'FO2001' },
  { label: 'FIC CERRADO SKANDIA CAT XXI', idFund: 'FO2101' },
  { label: 'FIC CERRADO SKANDIA CAT XXII', idFund: 'FO2201' },
  { label: 'FIC CERRADO SKANDIA CAT XXIII', idFund: 'FO2301' },
  { label: 'FIC CERRADO SKANDIA CAT XXIV', idFund: 'FO2401' },
  { label: 'FIC CERRADO SKANDIA CAT XIII', idFund: 'FO2701' },
  { label: 'FIC CERRADO SKANDIA CAT XXVIII', idFund: 'FO2801' },
  { label: 'FIC CERRADO SKANDIA CAT XXIX', idFund: 'FO2901' },
  { label: 'FIC CERRADO SKANDIA CAT VI', idFund: 'FO3001' },
  { label: 'FIC CAT Cerrado IV', idFund: 'FO3651' },
  { label: 'FIC CERRADO SKANDIA CAT VII', idFund: 'FO3652' },
  { label: 'FIC CERRADO SKANDIA CAT X', idFund: 'FO3653' },
  { label: 'FIC CAT Cerrado V', idFund: 'FO6003' },
  { label: 'FIC CERRADO SKANDIA CAT XVIII', idFund: 'FO8100' },
  { label: 'FIC CERRADO SKANDIA CAT VIII', idFund: 'FO9001' },
  { label: 'Old Mutual FIC CAT 180 VII', idFund: 'FOCAT6' },
  { label: 'FIC CAT I', idFund: 'FOCATI' },
  { label: 'Old Mutual FIC CAT V', idFund: 'FOCATV' },
];

/** Prospecto (`p`) y reglamento (`r`) públicos de un producto */
export interface DocumentosProducto {
  p?: string;
  r?: string;
}

const PROSPECTOS = 'https://www.skandia.co/documents/39464';

export const DOCUMENTOS_PRODUCTO: Readonly<Record<string, DocumentosProducto>> = {
  'Skandia Strategist Acciones Colombia': {
    p: `${PROSPECTOS}/1406234/prospecto-portafolio-Skandia-Strategist-Acciones-Colombia.pdf/`,
  },
  'Skandia Acciones Ecopetrol': {
    p: `${PROSPECTOS}/1406234/prospecto-portafolio-Skandia-Acciones-Ecopetrol.pdf/`,
  },
  'Skandia Acciones Grupo Cibest': {
    p: `${PROSPECTOS}/1406234/Prospecto-Portafolio-Skandia-Acciones-Grupo-Cibest.pdf/`,
  },
  'Skandia Acciones USA': {
    p: `${PROSPECTOS}/1406234/prospecto-portafolio-Skandia-Acciones-USA.pdf/`,
  },
  'Skandia Acciones Europa': {
    p: `${PROSPECTOS}/1406234/prospecto-portafolio-Skandia-Acciones-Europa.pdf/`,
  },
  'Skandia Acciones Global': {
    p: `${PROSPECTOS}/1406234/prospecto-portafolio-Skandia-Acciones-Global.pdf/`,
  },
  'Skandia Acciones Mercados Emergentes': {
    p: `${PROSPECTOS}/1406234/prospecto-portafolio-Skandia-Acciones-Mercados-Emergentes.pdf/`,
  },
  'Skandia Acciones Nuevas Tecnologías': {
    p: `${PROSPECTOS}/1406234/prospecto-portafolio-Skandia-Acciones-Nuevas-Tecnologias.pdf/`,
  },
  'Skandia Oportuno': {
    p: `${PROSPECTOS}/1406234/prospecto-portafolio-especial-inversion-Skandia-Oportuno.pdf/`,
  },
  'Skandia Commodities': {
    p: `${PROSPECTOS}/1406234/prospecto-portafolio-Skandia-Commodities.pdf/`,
  },
  'Skandia Strategist Inversión Mundo Sostenible Mayor Riesgo': {
    p: `${PROSPECTOS}/1406234/prospecto-portafolio-Skandia-Strategist-Inversion-Mundo-Sostenible-Mayor-Riesgo.pdf/`,
  },
  'Skandia Bitcoin': { p: `${PROSPECTOS}/1406234/Prospecto-Portafolio-Skandia-Bitcoin.pdf/` },
  'Skandia Bonos Colombia Plus': {
    p: `${PROSPECTOS}/1406239/prospecto-portafolio-Skandia-Bonos-Colombia-Plus.pdf/`,
  },
  'Skandia Strategist Moderado': {
    p: `${PROSPECTOS}/1406239/prospecto-portafolio-Skandia-Strategist-Moderado.pdf/`,
  },
  'Skandia Strategist Conservador': {
    p: `${PROSPECTOS}/1406231/prospecto-portafolio-Skandia-Strategist-Conservador.pdf/`,
  },
  'Skandia Renta Fija Global': {
    p: `${PROSPECTOS}/1406234/prospecto-portafolio-Skandia-Renta-Fija-Global.pdf/`,
  },
  'Skandia PRO': { p: `${PROSPECTOS}/1406231/prospecto-portafolio-Skandia-PRO.pdf/` },
  'Skandia Strategist Liquidez Colombia': {
    p: `${PROSPECTOS}/1406231/prospecto-portafolio-Skandia-Strategist-Liquidez-Colombia.pdf/`,
  },
  'Skandia Especial Vista': {
    p: `${PROSPECTOS}/1406665/prospecto-portafolio-especial-inversion-Skandia-Vista.pdf/`,
  },
  'Skandia Liquidez USA': {
    p: `${PROSPECTOS}/1406234/prospecto-portafolio-Skandia-Liquidez-USA.pdf/`,
  },
  'FIC Skandia Efectivo': {
    p: `${PROSPECTOS}/1410662/Prospecto-Skandia-Fondo-de-Inversion-Colectiva-Efectivo.pdf`,
    r: `${PROSPECTOS}/1410662/Reglamento-FIC+Efectivo.pdf`,
  },
  'FIC Skandia Monetario': {
    p: `${PROSPECTOS}/3904542/Fondo+de+Inversi%C3%B3n+Colectiva+Skandia+monetario.pdf`,
    r: `${PROSPECTOS}/3904542/Reglamento+FIC+Skandia+Monetario.pdf`,
  },
  'FIC Skandia Multiplazo': {
    p: `${PROSPECTOS}/1411821/Prospecto-Skandia-Fondo-de-Inversion-Colectiva-Multiplazo.pdf/`,
    r: `${PROSPECTOS}/1411821/Reglamento-FIC+Multiplazo.pdf/`,
  },
  'FIC Cerrado Inmobiliario Comprar para Arrendar': {
    p: `${PROSPECTOS}/1411826/Prospecto-Skandia-Fondo-de-Inversion-Colectiva-Comprar-para-Arrendar.pdf/`,
    r: `${PROSPECTOS}/1411826/Reglamento-Skandia-Fondo-de-Inversion-Colectiva-Comprar-para-Arrendar.pdf/`,
  },
};

/** Los CAT 6 y 12 meses tienen un prospecto por instancia (llave: el código de la instancia elegida) */
export const DOCUMENTOS_CAT: Readonly<Record<string, DocumentosProducto>> = Object.fromEntries(
  [...OPCIONES_CAT_6, ...OPCIONES_CAT_12].map(({ idFund }) => {
    const meses = idFund.startsWith('SKTD6') ? 6 : 12;
    const letra = idFund.slice(-1);
    return [
      idFund,
      {
        p: `${PROSPECTOS}/1406854/prospecto-portafolio-especial-skandia-CAT-${meses}-meses_-${letra}.pdf/`,
      },
    ];
  }),
);
