import { IdOportunidad, OPORTUNIDADES, TOTAL_CLIENTES } from '@features/mis-clientes/data/mis-clientes.mock';

export type Formato = 'Excel' | 'PDF';

export interface Informe {
  readonly id: string;
  readonly titulo: string;
  readonly descripcion: string;
  readonly formatos: readonly Formato[];
  readonly frecuencia: string;
  /** Oportunidad de «Detalle de clientes» que muestra los mismos clientes, si existe. */
  readonly oportunidad?: IdOportunidad;
}

const miles = (n: number) => n.toLocaleString('es-CO').replace(/,/g, '.');
const clientes = (id: IdOportunidad) => miles(OPORTUNIDADES.find((o) => o.id === id)!.clientes);

/** Informes de la cartera del asesor. Las cifras salen de las oportunidades de «Detalle de clientes». */
export const INFORMES: readonly Informe[] = [
  {
    id: 'cartera',
    titulo: 'Cartera completa',
    descripcion: `Tus ${miles(TOTAL_CLIENTES)} clientes con las columnas que elegiste en Detalle de clientes.`,
    formatos: ['Excel'],
    frecuencia: 'Se actualiza cada día',
  },
  {
    id: 'resumen',
    titulo: 'Resumen de tu cartera',
    descripcion: 'Saldo administrado, segmentos, Top 10 y proyección del mes, como en la pestaña Resumen.',
    formatos: ['PDF'],
    frecuencia: 'Cierre de cada mes',
  },
  {
    id: 'riesgo',
    titulo: 'Clientes en riesgo de irse',
    descripcion: `${clientes('ret')} clientes pidieron retiro, traslado o tienen una queja.`,
    formatos: ['Excel'],
    frecuencia: 'Se actualiza cada día',
    oportunidad: 'ret',
  },
  {
    id: 'monoproducto',
    titulo: 'Clientes con un solo producto',
    descripcion: `${clientes('cross')} clientes para ofrecer el segundo producto.`,
    formatos: ['Excel'],
    frecuencia: 'Se actualiza cada semana',
    oportunidad: 'cross',
  },
  {
    id: 'cumpleanos',
    titulo: 'Cumpleaños del mes',
    descripcion: `${clientes('cum')} clientes cumplen años este mes.`,
    formatos: ['Excel'],
    frecuencia: 'Inicio de cada mes',
    oportunidad: 'cum',
  },
  {
    id: 'movimientos',
    titulo: 'Movimientos de tus clientes',
    descripcion: 'Aportes, retiros y traslados del mes, cliente por cliente.',
    formatos: ['Excel', 'PDF'],
    frecuencia: 'Se actualiza cada día',
  },
];
