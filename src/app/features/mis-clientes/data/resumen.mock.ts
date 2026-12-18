import { Segmento } from '@features/mis-clientes/data/mis-clientes.mock';

// Datos de ejemplo de la pestaña «Resumen» de Mis clientes (diseño «resumen asesores» de Figma).
// Cuadran con EVOLUCION, TOTAL_CLIENTES y la proyección: ver utils/resumen.spec.ts.

/** Nombres de los meses, para el selector de período y los ejes. */
export const MESES_LARGOS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;
export const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'] as const;

/** Año en curso y mes de hoy (0 = enero). Diciembre va hasta hoy. */
export const ANIO_ACTUAL = 2026;
export const MES_HOY = 11;

/** Clientes nuevos por mes. Suman los de EVOLUCION (2025: 2.640; 2026 hasta hoy: 1.950). */
export const NUEVOS_MES: Readonly<Record<2025 | 2026, readonly number[]>> = {
  2025: [236, 228, 241, 219, 225, 214, 230, 221, 209, 218, 205, 194],
  2026: [173, 187, 175, 181, 169, 158, 171, 158, 149, 166, 139, 124],
};

/** Clientes perdidos por mes. Suman los de EVOLUCION (2025: 1.780; 2026 hasta hoy: 1.890). */
export const PERDIDOS_MES: Readonly<Record<2025 | 2026, readonly number[]>> = {
  2025: [142, 139, 151, 147, 146, 150, 152, 149, 148, 153, 150, 153],
  2026: [150, 148, 161, 155, 160, 158, 163, 170, 166, 172, 182, 105],
};

/** Saldo administrado (AUM) por segmento, hoy. Suma el saldo de la cartera (1,21 billones). */
export const AUM_SEGMENTO: readonly { segmento: Segmento; saldo: number }[] = [
  { segmento: 'Finanzas Personales', saldo: 382e9 },
  { segmento: 'Privilegio', saldo: 401e9 },
  { segmento: 'Elite', saldo: 296e9 },
  { segmento: 'Wealth', saldo: 131e9 },
];

/** Los 10 clientes con más saldo administrado, hoy. Nombres ficticios. */
export const TOP_CLIENTES: readonly { nombre: string; saldo: number }[] = [
  { nombre: 'Ricardo Montoya', saldo: 11.8e9 },
  { nombre: 'Beatriz Londoño', saldo: 9.6e9 },
  { nombre: 'Gustavo Echeverri', saldo: 8.1e9 },
  { nombre: 'Claudia Ferro', saldo: 6.9e9 },
  { nombre: 'Santiago Vélez', saldo: 5.4e9 },
  { nombre: 'Mónica Herrán', saldo: 4.7e9 },
  { nombre: 'Álvaro Castaño', saldo: 3.8e9 },
  { nombre: 'Jorge Iván Duque', saldo: 2970400000 },
  { nombre: 'Lucía Bermúdez', saldo: 2.31e9 },
  { nombre: 'Laura Restrepo Gómez', saldo: 1840250000 },
];

/** Fecha de la última actualización de los datos (pie de la vista). */
export const ACTUALIZACION = '4/Dic/26';
