import { lineaFp } from '@features/radiografia/data/relacion.mock';
import { GrupoProductos, KpiResumen, RelacionIntegral } from '@features/radiografia/interfaces/resumen';
import { ParAnual } from '@features/radiografia/interfaces/sin-pac';

/**
 * Piloto sin Plan de Ahorro Corporativo con la regla de agencia asignada (definición con negocio del 18 dic 2026;
 * datos ficticios). La empresa se asigna a la agencia que vinculó más clientes nuevos de la empresa en los últimos
 * 24 meses, en cualquier línea de negocio, y se revisa en cada corte anual.
 * - Director de la agencia asignada: vista gerencial, con «Agencia asignada / Otras agencias».
 * - Director de otra agencia: vista de asesor con los clientes de su agencia.
 * - Asesor (de cualquier agencia): vista de asesor con sus clientes.
 */
export const EMPRESA_PILOTO = {
  nombre: 'Empresa XYZ S.A.S.',
  nit: 'NIT 901.234.567-8',
  agenciaAsignada: 'Agencia Norte',
  /** Agencia del director de otra agencia y del asesor. */
  agenciaOtra: 'Agencia Centro',
  clientesNuevosAgencia: 3,
  clientesNuevosTotal: 5,
  corte: '17 dic 2026',
} as const;

/** En el piloto, el desglose deja de ser relativo a quien mira («Tu agencia») y pasa a «Agencia asignada». */
export const rotuloAgencia = (texto: string, piloto: boolean): string =>
  piloto ? texto.replace('Tu agencia', 'Agencia asignada') : texto;

/** Producto de la empresa para quien no es de la agencia asignada: sin saldo y sin decir qué agencia lo atiende. */
export const PRODUCTOS_BLOQUEADOS_PILOTO: readonly GrupoProductos[] = [
  {
    titulo: 'Ahorro e inversión',
    icono: 'savings',
    productos: [{ nombre: 'Tesorería | #301000527714', meta: 'Fondo De Inversión Colectiva Skandia Efectivo · Lo atiende la agencia asignada' }],
  },
];

// ── Director de otra agencia (Agencia Centro): solo los 4 clientes de su agencia ──

export const KPIS_RESUMEN_ODA: readonly KpiResumen[] = [
  { etiqueta: 'Clientes de tu agencia en la empresa', valor: '4', sub: 'Los atienden 2 asesores de Agencia Centro' },
  {
    etiqueta: 'Cross-sell 2P+ de tu agencia',
    ayuda: {
      etiqueta: 'Qué es el cross-sell 2P+',
      partes: [{ t: 'Porcentaje de clientes que tienen ' }, { t: '2 o más líneas de producto', b: true }, { t: ' con Skandia.' }],
    },
    valor: '25,0%',
    sub: '1 de 4 clientes tiene 2 o más productos',
  },
  {
    etiqueta: 'Activos de tu agencia en la empresa',
    ayuda: {
      etiqueta: 'Qué son los activos de tu agencia',
      partes: [{ t: 'Activos que tu agencia administra para sus clientes de esta empresa en obligatoria, voluntaria, cesantías y fiduciaria.' }],
    },
    valor: '$420 M',
    sub: 'Tus clientes no tienen seguros',
  },
  {
    etiqueta: 'Neto de clientes 2026',
    ayuda: { etiqueta: 'Qué es el neto', partes: [{ t: 'Clientes nuevos menos clientes perdidos', b: true }, { t: ' en el año.' }] },
    valor: '0',
    sub: '1 nuevo · 1 perdido (a octubre)',
  },
];

export const EVOLUCION_ODA: readonly ParAnual[] = [
  { anio: '2024', nuevos: 1, perdidos: 0 },
  { anio: '2025', nuevos: 1, perdidos: 0 },
  { anio: '2026*', nuevos: 1, perdidos: 1 },
];
/** Conteos 1P–4P+, segmentos y edades de los 4 clientes de la agencia. */
export const PRODUCTOS_ODA: readonly [number, number, number, number] = [3, 1, 0, 0];
export const SEGMENTOS_ODA: readonly [number, number, number, number] = [3, 1, 0, 0];
export const EDAD_ODA: readonly [number, number, number, number] = [1, 2, 1, 0];
export const TOTAL_ODA = 4;

export const RELACION_ODA: RelacionIntegral = {
  titulo: 'Líneas de negocio de tu agencia',
  sub: 'Lo que tienen los clientes de tu agencia en esta empresa.',
  leyenda: [],
  lineas: [lineaFp('Pensión obligatoria', '$300,0 M', 100, true, 4), lineaFp('Pensión voluntaria', '$120,0 M', 40, true)],
  // La especificación no trae hallazgo para esta vista
  hallazgo: [],
};
