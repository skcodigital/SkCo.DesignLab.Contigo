// Catálogo de productos del asistente (los mismos valores de producción; los nombres son los públicos de Skandia).

/**
 * Fila de catálogo: [clasificación, nombre, tipo de renta / plazo, ¿es renovable?, código del fondo].
 * Los renovables tipo CAT no tienen código propio (cada instancia tiene el suyo, ver `opciones-cat.ts`), igual que
 * los dos fondos de Fiduciaria que aún no tienen código: para ellos la llave es el nombre (ver `llaveFondo`).
 */
export type FilaFondo = readonly [
  clasificacion: string,
  nombre: string,
  tipoRenta: string,
  renovable?: number,
  codigo?: string,
];

/** Portafolios del Fondo Voluntario de Pensión (Skandia AFP-ACCAI S.A.) */
export const FONDOS_FVP: readonly FilaFondo[] = [
  ['Simple', 'Skandia Strategist Acciones Colombia', 'Renta variable', undefined, 'SKACP'],
  ['Simple', 'Skandia Acciones Ecopetrol', 'Renta variable', undefined, 'SKDEC2'],
  ['Simple', 'Skandia Acciones Grupo Cibest', 'Renta variable', undefined, 'OMBCLM'],
  ['Simple', 'Skandia Acciones USA', 'Renta variable', undefined, 'SKAUSA'],
  ['Simple', 'Skandia Acciones Europa', 'Renta variable', undefined, 'SKAEUR'],
  ['Simple', 'Skandia Acciones Global', 'Renta variable', undefined, 'OMACCG'],
  ['Simple', 'Skandia Acciones Mercados Emergentes', 'Renta variable', undefined, 'SKACCE'],
  ['Simple', 'Skandia Acciones Nuevas Tecnologías', 'Renta variable', undefined, 'OMACTE'],
  ['Complejo', 'Skandia Oportuno', '', undefined, 'SKOPOR'],
  ['Complejo', 'Skandia Commodities', 'Renta variable', undefined, 'SKDAPC'],
  [
    'Complejo',
    'Skandia Strategist Inversión Mundo Sostenible Mayor Riesgo',
    'Renta variable',
    undefined,
    'SKEXTP',
  ],
  ['Complejo', 'Skandia Bitcoin', 'Renta variable', undefined, 'SKABIT'],
  ['Simple', 'Skandia Bonos Colombia Plus', 'Renta fija largo plazo', undefined, 'SKERFL'],
  ['Complejo', 'Skandia Strategist Moderado', 'Renta fija largo plazo', undefined, 'SKCOLX'],
  ['Complejo', 'Skandia Strategist Conservador', 'Renta Fija Mediano Plazo', undefined, 'SKMMK'],
  ['Complejo', 'Skandia Renta Fija Global', 'Renta Fija Mediano Plazo', undefined, 'SKBOGL'],
  ['Simple masivo', 'Skandia PRO', 'Renta Fija Corto Plazo', undefined, 'SKPRO2'],
  [
    'Simple masivo',
    'Skandia Strategist Liquidez Colombia',
    'Renta Fija Corto Plazo',
    undefined,
    'SKTEMP',
  ],
  ['Simple masivo', 'Skandia Especial Vista', 'Renta Fija Corto Plazo', undefined, 'SKESVI'],
  ['Simple', 'Skandia Liquidez USA', 'Renta Fija Corto Plazo', undefined, 'SKMONY'],
  ['Simple masivo', 'Especial Skandia CAT 6 meses', 'Renta fija corto plazo · renovable', 1],
  ['Simple masivo', 'Especial Skandia CAT 12 meses', 'Renta fija corto plazo · renovable', 1],
];

/** Fondos de Inversión Colectiva y de Capital Privado (Skandia Fiduciaria S.A.) */
export const FONDOS_FIC: readonly FilaFondo[] = [
  ['Simple masivo', 'FIC Skandia Efectivo', 'Renta fija corto plazo', undefined, '2010U'],
  ['Simple masivo', 'FIC Skandia Monetario', 'Renta fija corto plazo', undefined, 'FOMONE'],
  ['Simple masivo', 'FIC Cerrado Skandia CAT', 'Renta fija corto plazo · oportunidad puntual', 1],
  ['Simple', 'FIC Skandia Multiplazo', 'Renta fija corto plazo', undefined, 'FORFLO'],
  [
    'Complejo',
    'FIC Cerrado Inmobiliario Comprar para Arrendar',
    'Inmobiliario',
    undefined,
    'FOINMA',
  ],
  [
    'Complejo',
    'Fondo de Capital Privado Alternativo / Impacto',
    'Alternativo',
    undefined,
    'FOAT01',
  ],
  [
    'Complejo',
    'Fondo Capital Privado Skandia Alternativo - Compartimiento Crédito Impulso',
    'Alternativo',
  ],
  ['Complejo', 'FICI Skandia Urbano', 'Inmobiliario · Rent to Own'],
];

/** El FIC que siempre se ofrece al final cuando la distribución quedó bloqueada */
export const FIC_CAT = 'FIC Cerrado Skandia CAT';

/** Productos de Fiduciaria recomendados a Persona Natural según su perfil */
export const FIC_RECOMENDADOS: Readonly<Record<string, readonly string[]>> = {
  Prudente: ['FIC Skandia Efectivo', 'FIC Skandia Monetario'],
  Observador: [
    'FIC Skandia Efectivo',
    'FIC Skandia Monetario',
    'FIC Skandia Multiplazo',
    'FICI Skandia Urbano',
  ],
  Arriesgado: [
    'FIC Skandia Efectivo',
    'FIC Skandia Monetario',
    'FIC Skandia Multiplazo',
    'Fondo de Capital Privado Alternativo / Impacto',
    'FIC Cerrado Inmobiliario Comprar para Arrendar',
    'FICI Skandia Urbano',
  ],
};

/** Requisitos documentales propios de algunos productos (se suman a los de su línea) */
export const REQUISITOS_PRODUCTO: Readonly<Record<string, readonly string[]>> = {
  'Fondo de Capital Privado Alternativo / Impacto': [
    'Carta de aceptación del producto',
    'Tope de concentración (aplicable a Fondos de Capital Privado): el monto no puede superar el 20% del patrimonio bruto o de los ingresos líquidos, el que sea mayor',
  ],
  'Fondo Capital Privado Skandia Alternativo - Compartimiento Crédito Impulso': [
    'Carta de aceptación del producto',
    'Tope de concentración (aplicable a Fondos de Capital Privado): el monto no puede superar el 20% del patrimonio bruto o de los ingresos líquidos, el que sea mayor',
  ],
  'FIC Skandia Multiplazo': [
    'Encuesta de perfil y recomendación profesional (exigencia interna, más estricta que la norma para productos simples)',
  ],
  'FIC Cerrado Inmobiliario Comprar para Arrendar': [
    'Verificar condiciones de liquidez y plazo de salida antes de la radicación',
  ],
  'FICI Skandia Urbano': [
    'Verificar condiciones de liquidez y ventana de salida (desde el año 2; duración del fondo 7 años) antes de la radicación',
  ],
};

/** Productos de capital privado que no exigen prospecto (en su lugar piden la carta de aceptación) */
export const PRODUCTOS_SIN_PROSPECTO: ReadonlySet<string> = new Set([
  'Fondo de Capital Privado Alternativo / Impacto',
  'Fondo Capital Privado Skandia Alternativo - Compartimiento Crédito Impulso',
]);
