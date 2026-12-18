// Simulación de Skandia del retiro (datos ficticios): las cifras oficiales de un retiro por lo que necesita el
// cliente, con el detalle por aporte. Reemplazan al estimado donde el retiro es del contrato por ese monto.

/** Lo que le falta a un aporte para un beneficio: `{ 0, 0 }` es que ya lo cumplió. */
export interface Plazo {
  meses: number;
  dias: number;
}

/** Aporte ficticio de un contrato para la simulación: de dónde sale el retiro y cuánto le falta. */
export interface AporteBase {
  /** Fecha del aporte (ISO). */
  fecha: string;
  /** Parte del retiro que sale de este aporte (las del contrato suman 1). */
  parte: number;
  /** Proporción de rendimientos en lo que sale del aporte. */
  rend: number;
  /** Tasa de retención contingente del aporte (0 si sale sin ella). */
  rc: number;
  /** Lo que le falta para el beneficio tributario. Ya cumplido: sale sin retenciones. */
  faltaBeneficio: Plazo;
  /** Lo que le falta para la permanencia (solo capital más seguro). */
  faltaPermanencia?: Plazo;
}

/** Datos ficticios con los que se simula el retiro de un contrato, en el orden en que salen los aportes. */
export interface BaseSimulacion {
  /** Comisión por retiro: proporción de lo que sale del contrato (0 si no cobra). */
  comision: number;
  aportes: readonly AporteBase[];
}

/** Un aporte del que sale el retiro en la simulación. */
export interface AporteSimulado {
  /** Fecha del aporte (ISO). */
  fecha: string;
  capital: number;
  rendimientos: number;
  /** Retención sobre rendimientos. */
  retencion: number;
  contingente: number;
  comision: number;
  faltaBeneficio: Plazo | null;
  faltaPermanencia: Plazo | null;
}

/** La simulación de Skandia del retiro de un contrato por lo que recibe el cliente. */
export interface SimulacionOficial {
  /** Id del contrato. */
  contrato: string;
  /** Lo que recibe el cliente. */
  valor: number;
  /** Fecha efectiva con la que se simuló (ISO). */
  fechaEfectiva: string;
  /** Capital y rendimientos que salen del contrato. */
  capital: number;
  rendimientos: number;
  contingente: number;
  /** Retención sobre rendimientos. */
  retencion: number;
  comision: number;
  /** contingente + retención + comisión. */
  totalCargos: number;
  /** Lo que sale del contrato: valor + cargos (sin el 4×1000). */
  totalDebito: number;
  aportes: readonly AporteSimulado[];
}

export type EstadoSimulacion =
  | { estado: 'cargando' }
  | { estado: 'ok'; datos: SimulacionOficial }
  | { estado: 'error' };

/** Simulaciones pedidas en la conversación, por clave (contrato y lo que recibe). */
export type SimulacionesOficiales = Readonly<Record<string, EstadoSimulacion>>;

/** De dónde salen las cifras de un retiro, para decirlo debajo de ellas. */
export type FuenteCifras =
  | { tipo: 'skandia'; fechaEfectiva: string }
  | { tipo: 'cargando' }
  | { tipo: 'estimado'; porque: 'error' | 'no-aplica' };

/** Aporte del retiro que cumple pronto el beneficio tributario o la permanencia. */
export interface AportePorCumplir {
  aporte: AporteSimulado;
  tipo: 'beneficio' | 'permanencia';
  plazo: Plazo;
}

/** Cifras del retiro decidido que quedan en el registro del cierre. */
export interface RegistroCifras {
  fuente: 'skandia' | 'estimado';
  fechaEfectiva: string | null;
  recibe: number;
  contingente: number;
  retencion: number;
  comision: number;
  /** 4×1000 estimado. */
  gmf: number;
  /** Valor total del retiro (lo que sale del contrato más el 4×1000). */
  total: number;
}
