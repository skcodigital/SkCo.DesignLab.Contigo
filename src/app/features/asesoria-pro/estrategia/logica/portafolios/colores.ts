/**
 * Colores de la revisión de estrategia: contratos y composición. Son variables CSS de Wealth Navigator (--chart-*,
 * --contrato-*, --clase-*, --portafolio-*): la interfaz las define.
 *
 * Port parcial de Wealth Navigator: sin los colores de movimientos, comparación, aportes e inflación.
 */
import type { GrupoClase, Moneda } from './analisis-ficha';

/** Colores de los contratos, en el orden en que llegan */
export const COLORES_CONTRATO = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--contrato-3)',
  'var(--contrato-4)',
  'var(--chart-5)',
];

export const colorContrato = (i: number) =>
  COLORES_CONTRATO[i % COLORES_CONTRATO.length] ?? 'var(--chart-1)';

/** «En qué invierte»: el color de cada grupo de clases de activo de la ficha técnica */
export const COLOR_GRUPO_CLASE: Record<GrupoClase, string> = {
  'rf-publica': 'var(--clase-rf-publica)',
  'rf-privada': 'var(--clase-rf-privada)',
  // Solo para lo que no puede llevar rayas (texto, un punto); en barras y tortas va con RAYAS_GRUPO
  'rf-local': 'var(--clase-rf-publica)',
  'rf-internacional': 'var(--clase-rf-internacional)',
  'rv-local': 'var(--clase-rv-local)',
  'rv-internacional': 'var(--clase-rv-internacional)',
  alternativos: 'var(--clase-alternativos)',
  // Solo para lo que no puede llevar rayas; en barras y tortas va con RAYAS_GRUPO
  cripto: 'var(--clase-alternativos)',
  liquidez: 'var(--clase-liquidez)',
  derivados: 'var(--clase-otros)',
  otros: 'var(--clase-otros)',
};

/** Las clases agrupadas: la renta fija con el color de la deuda privada, la variable con el de las acciones locales */
export const COLOR_FAMILIA = {
  'renta-fija': 'var(--clase-rf-privada)',
  'renta-variable': 'var(--clase-rv-local)',
  liquidez: 'var(--clase-liquidez)',
  alternativos: 'var(--clase-alternativos)',
  cripto: 'var(--clase-alternativos)',
  otros: 'var(--clase-otros)',
} as const;

/**
 * Grupos que se dibujan con rayas de dos colores en vez de un color propio: la renta fija local del informe mensual
 * es deuda pública y privada sin separar, así que lleva los dos (y no hace falta un noveno color, que con daltonismo
 * se confundiría con los demás). Bitcoin, aparte de los alternativos, lleva su color rayado con el de las demás clases.
 */
export const RAYAS_GRUPO: Partial<Record<GrupoClase, readonly [string, string]>> = {
  'rf-local': ['var(--clase-rf-publica)', 'var(--clase-rf-privada)'],
  cripto: ['var(--clase-alternativos)', 'var(--clase-otros)'],
};

/** «En qué está invertido» por portafolio: seis colores en orden fijo; los demás portafolios van juntos */
export const COLORES_PORTAFOLIO = [
  'var(--portafolio-1)',
  'var(--portafolio-2)',
  'var(--portafolio-3)',
  'var(--portafolio-4)',
  'var(--portafolio-5)',
  'var(--portafolio-6)',
] as const;

/** Fondo CSS de unas rayas a 135° de 3 px */
export const fondoRayas = ([a, b]: readonly [string, string]) =>
  `repeating-linear-gradient(135deg, ${a} 0 3px, ${b} 3px 6px)`;

/** Fondo CSS de un grupo de clases (color o rayas) */
export const fondoGrupoClase = (g: GrupoClase) => {
  const rayas = RAYAS_GRUPO[g];
  return rayas ? fondoRayas(rayas) : COLOR_GRUPO_CLASE[g];
};

/** Moneda de las inversiones (informe mensual): pesos con el color de Colombia, dólares con el del exterior */
export const COLOR_MONEDA: Record<Moneda, string> = {
  cop: 'var(--clase-rf-privada)',
  usd: 'var(--clase-rf-internacional)',
  eur: 'var(--clase-alternativos)',
  otras: 'var(--clase-otros)',
};

/** Calidad crediticia de las inversiones (Nación, grado de inversión, especulativo, sin calificación, otras) */
export const COLOR_CALIDAD = {
  soberano: 'var(--clase-rf-publica)',
  'grado-inversion': 'var(--clase-rf-privada)',
  especulativo: 'var(--warning)',
  'sin-calificacion': 'var(--clase-liquidez)',
  otra: 'var(--clase-otros)',
} as const;

/** Saldo cuya composición no se conoce (sin ficha guardada): rayado sobre este color, nunca una clase más */
export const COLOR_SIN_FICHA = 'var(--muted-foreground)';
export const FONDO_SIN_FICHA =
  'repeating-linear-gradient(135deg, color-mix(in srgb, var(--muted-foreground) 60%, transparent) 0 2px, transparent 2px 5px)';

/** Dónde están los emisores según su sector */
export const COLOR_ZONA = {
  local: 'var(--clase-rf-privada)',
  internacional: 'var(--clase-rf-internacional)',
  'sin-dato': 'var(--clase-otros)',
} as const;
