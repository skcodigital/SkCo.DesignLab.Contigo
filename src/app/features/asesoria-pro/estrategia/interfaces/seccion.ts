/**
 * Una sección de datos con su estado, como llega en el laboratorio de Lovable: lo que no llega se dice
 * («sin-datos» o «error»), nunca se rellena. En el DesignLab todo es ficticio y casi siempre llega «ok».
 */
export type Seccion<T> =
  | { estado: 'ok'; datos: T; aviso?: string }
  | { estado: 'sin-datos'; aviso?: string; motivo?: 'vacio' | 'forma-inesperada' }
  | { estado: 'error'; mensaje: string; servicio?: string; http?: number };
