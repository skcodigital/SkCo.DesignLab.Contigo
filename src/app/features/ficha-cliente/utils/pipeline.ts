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
