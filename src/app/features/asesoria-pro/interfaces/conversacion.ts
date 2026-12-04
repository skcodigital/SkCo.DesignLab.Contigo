import { RegistroCifras, SimulacionesOficiales } from './simulacion';

export type Etapa = 1 | 2 | 3 | 4;
export type Motivo = 'liquidez' | 'vivienda' | 'objetivo' | 'rendimientos' | 'otro';
export type Cuando = 'esta-semana' | 'este-mes' | 'en-meses';
/** Chip marcado en «¿Para cuándo lo necesita?» (incluye «Con fecha»). */
export type OpcionCuando = Cuando | 'fecha';
export type PreguntaEntender = 'motivo' | 'cuando';
export type SiNo = 'si' | 'no';
export type RespuestaRx = 'si' | 'no' | 'nosabe';
export type Preferencia = 'retiro' | 'total' | 'credito' | 'combo' | 'noretira';
export type Decision = Preferencia | 'noretira' | 'pensara' | 'fuera';
export type Tramite = 'portal' | 'especificado' | 'credito';
export type EstadoConv = 'en-curso' | 'cerrada-seguimiento' | 'finalizada';
export type MetodoImpuesto = 'preguntas' | 'tarifa';
export type VistaAportes = 'resumen' | 'tabla';
export type PeriodoRent = 'inicio' | '12' | '6' | '3';
export type OrigenConv = 'mision' | 'catalogo' | 'historial';
export type ProximoPaso = 'resumen';
/** Herramienta donde el asesor agenda la reunión de seguimiento (con la fecha y la hora que ya eligió). */
export type HerramientaAgenda = 'google' | 'teams' | 'ios';
/**
 * borrador (fecha y hora elegidas) → pendiente (abrió la herramienta: ¿la agendaste?) → «si» o «no».
 * Si cambia la fecha o la hora después, vuelve a borrador: hay que agendarla de nuevo.
 */
export type EstadoAgenda = 'borrador' | 'pendiente' | 'si' | 'no';

export interface AgendaSeguimiento {
  /** Herramienta elegida; `null` mientras solo hay fecha y hora. */
  via: HerramientaAgenda | null;
  estado: EstadoAgenda;
  /** `AAAA-MM-DD` y `HH:MM` que eligió el asesor (se envían a la herramienta). */
  fecha: string;
  hora: string;
}

/** Reunión con herramienta elegida. */
export type AgendaConVia = AgendaSeguimiento & { via: HerramientaAgenda };

export interface EstadoImpuestos {
  metodo: MetodoImpuesto;
  /** Pregunta actual (1–4); 5 = todas respondidas. */
  paso: number;
  ingreso: number;
  benef: RespuestaRx | null;
  otros: number | null;
  otrosTmp: number;
  dep: SiNo | null;
  tarifa: string;
}

/** Simulador del crédito en el panel de detalle (parte del crédito de la caja). */
export interface SimCredito {
  para: number;
  monto: number;
  fecha: string;
  abono: boolean;
  fAbono: string;
  vAbono: number;
}

export interface MensajeCierre {
  t: string;
  ok?: boolean;
}

/** Estado completo de una conversación «Acompañamiento al retirar» (el `st` del prototipo). */
export interface EstadoConversacion {
  etapa: Etapa;
  visitadas: readonly Etapa[];
  monto: number;
  motivo: Motivo | null;
  otro: string;
  cuando: Cuando | null;
  fecha: string;
  fechaTipo: 'fecha' | 'meses' | null;
  abierta: PreguntaEntender | null;
  eligeFecha: boolean;
  pen: SiNo | null;
  ctMarc: string | null;
  ctConf: string | null;
  pref: Preferencia | null;
  plazo: number | null;
  noRepone: boolean;
  rx: RespuestaRx | null;
  rxInfo: boolean;
  lm: boolean;
  dec: Decision | null;
  tram: Tramite | null;
  np: Readonly<Record<ProximoPaso, boolean>>;
  /** Dónde se agendó la reunión de seguimiento (queda registrada aunque no se cierre el acompañamiento). */
  agenda: AgendaSeguimiento | null;
  notas: string;
  validar: boolean;
  msg: MensajeCierre | null;
  cerrado: boolean;
  fuera: boolean;
  estado: EstadoConv;
  resultado: string | null;
  segHasta: string;
  enviado: boolean;
  segundos: number;
  imp: EstadoImpuestos;
  cr: SimCredito | null;
  /** Crédito que el asesor fijó en «Retiro + Crédito Impulso» (null = lo que falta o el mínimo). */
  creditoCombo: number | null;
  apVista: VistaAportes;
  rentPer: PeriodoRent;
  verCalc: boolean;
  /**
   * Simulaciones de Skandia pedidas al llegar a las fichas, por contrato y monto. Con la conversación cerrada no se
   * piden: se usan las que ya estaban.
   */
  oficiales?: SimulacionesOficiales;
  /** Cifras del retiro decidido que quedaron en el registro del cierre. */
  cifrasRetiro?: RegistroCifras | null;
}

export interface Conversacion {
  id: number;
  origen: OrigenConv;
  estado: EstadoConv;
  creada: Date;
  st: EstadoConversacion;
}
