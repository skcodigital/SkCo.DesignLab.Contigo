import { FECHA_APAGADO_PIPELINE, FUNCIONES_EN_CONTIGO } from '../constants/pipeline';
import { FuncionEnContigo, FuncionPipelineId } from '../interfaces/pipeline';
import { TipoProducto } from '../interfaces/productos';
import { diasEntre } from './fechas';

/** Días que faltan para el apagado de Pipeline, contados por fecha (sin importar la hora). 0 o menos: ya se apagó. */
export function diasParaApagado(hoy: Date, apagado: Date = FECHA_APAGADO_PIPELINE): number {
  return diasEntre(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()), apagado);
}

/** Contrato que se abre: el actual si la función está construida ahí; si no, el primero donde lo está. */
export function contratoDestino(funcion: FuncionEnContigo, actual: TipoProducto | null): TipoProducto {
  return actual !== null && funcion.tipos.includes(actual) ? actual : funcion.tipos[0];
}

/** Movimientos que son aportes (en el FIC se llaman «Adición»): los que tienen detalle de aporte. */
export function esAporte(tipo: string): boolean {
  return tipo === 'Adición' || tipo.startsWith('Aporte');
}

export function buscarFuncion(id: FuncionPipelineId): FuncionEnContigo {
  return FUNCIONES_EN_CONTIGO.find((f) => f.id === id) ?? FUNCIONES_EN_CONTIGO[0];
}

/**
 * La sala de ayuda: «abierta» en el horario; «antes» si ese día aún no abre; «manana» si ya cerró y abre al día
 * siguiente; null antes de esa semana o desde que cierra el último día (la tarjeta no se muestra).
 */
export function estadoReunion(
  ahora: Date,
  r: { desde: Date; hasta: Date; horaInicio: number; horaFin: number },
): 'abierta' | 'antes' | 'manana' | null {
  const dia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  if (dia < r.desde || dia > r.hasta) return null;
  const h = ahora.getHours() + ahora.getMinutes() / 60;
  if (h < r.horaInicio) return 'antes';
  if (h < r.horaFin) return 'abierta';
  return dia < r.hasta ? 'manana' : null;
}
