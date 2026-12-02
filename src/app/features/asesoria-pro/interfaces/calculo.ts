import { Contrato } from './contrato';
import { EstadoSimulacion, SimulacionOficial } from './simulacion';

/** Lo que se descuenta del contrato (D) para que el cliente reciba R, con retenciones, comisión y 4×1000. */
export interface Calculo {
  R: number;
  D: number;
  g: number;
  rcA: number;
  rrA: number;
  /** Comisión por retiro (solo la trae la simulación de Skandia). */
  com: number;
  cubre: boolean;
  ex: number;
  sr: number;
  cc: number;
  /** Simulación de Skandia de la que salen las cifras; sin ella, son el estimado. */
  oficial?: SimulacionOficial;
}

export interface Retiro extends Calculo {
  imp: number;
  perm: number;
  tasa: number;
  noEx: number;
  srRend: number;
  srCap: number;
}

export interface Bloqueo {
  c: Contrato;
  b: number;
  disp: number;
}

export interface Credito {
  M: number;
  cap: number;
  dias: number;
  int: number;
  total: number;
  costo: number;
  gmf: number;
  resp: number;
  bloq: Bloqueo[];
  faltaResp: number;
  pago: Date;
  conPlazo: boolean;
  tope: boolean;
}

export interface Combo {
  kt: Retiro;
  falta: number;
  disp: number;
  M: number;
  cr: Credito;
  recibe: number;
  cubre: boolean;
  /** El crédito se fijó en el mínimo a desembolsar (lo que faltaba era menor). */
  minimo: boolean;
  /** Rango del crédito que el asesor puede elegir (al subirlo, baja el retiro). */
  mMin: number;
  mMax: number;
}

export interface Ficha {
  c: Contrato;
  k: Calculo;
  desc: number;
  /** Simulación de Skandia de la ficha (null si no aplica o no se pidió). */
  estado: EstadoSimulacion | null;
}

export interface Impuesto {
  txt: string;
  nota: string;
  accion: string;
  min: number;
  max: number;
  no: number;
  si: number;
  tope?: number;
}

export type TipoCaja = 'retiro' | 'credito' | 'total' | 'combo';

/** Cajas de la etapa Opciones para el contrato elegido. */
export interface Cajas {
  c: Contrato;
  k: Retiro;
  kt: Retiro;
  cb: Combo | null;
  unico: boolean;
  viv: boolean;
  list: TipoCaja[];
}

/** Simulación del crédito en el panel de detalle. */
export interface CreditoPanel {
  M: number;
  cap: number;
  dias: number;
  int: number;
  total: number;
  intA: number;
  bajo: number;
  resp: number;
}
