import { TEXTOS_SIMULACION } from '../constants/textos';
import { FECHA_EFECTIVA, RETENCION_RENDIMIENTOS } from '../data/contratos.mock';
import { Calculo } from '../interfaces/calculo';
import { Contrato } from '../interfaces/contrato';
import {
  AporteBase,
  AportePorCumplir,
  AporteSimulado,
  BaseSimulacion,
  EstadoSimulacion,
  FuenteCifras,
  Plazo,
  RegistroCifras,
  SimulacionOficial,
} from '../interfaces/simulacion';
import { deIso, fechaConAnio, pesos } from './formato';

// Simulación de Skandia del retiro (datos ficticios, sin servicio). Se pide por cada contrato que cubre lo que necesita
// el cliente, sin condición especial; donde el retiro es de ese contrato por ese monto, sus cifras reemplazan las del
// estimado. Lo hipotético (retiro total, otros montos) sigue estimado y el 4×1000 sigue siendo la línea estimada.

/** Se destacan los aportes que cumplen el beneficio tributario o la permanencia en estos meses o menos. */
export const MESES_POR_CUMPLIR = 6;

/** 4×1000 sobre lo que recibe. */
const GMF = 0.004;

export const claveSimulacion = (contrato: string, valor: number): string => `${contrato}:${Math.round(valor)}`;

export const yaCumplio = (p: Plazo): boolean => p.meses === 0 && p.dias === 0;

/**
 * Simulación ficticia del retiro de un contrato por lo que recibe el cliente (`valor`): reparte lo que sale entre los
 * aportes según su parte y a cada uno le cobra sus retenciones y la comisión. Los aportes que ya cumplieron el beneficio
 * tributario salen sin retenciones. Cuadra al peso: valor + cargos = lo que sale = capital + rendimientos.
 */
export function simulacionDe(
  contrato: string,
  base: BaseSimulacion,
  valor: number,
  fechaEfectiva: string = FECHA_EFECTIVA,
): SimulacionOficial {
  const R = Math.round(valor);
  const partes = base.aportes.reduce((s, a) => s + a.parte, 0) || 1;
  const neto = (a: AporteBase): number =>
    (yaCumplio(a.faltaBeneficio) ? 1 : 1 - a.rc - RETENCION_RENDIMIENTOS * a.rend) - base.comision;
  const factor = base.aportes.reduce((s, a) => s + (a.parte / partes) * neto(a), 0);
  const sale = factor > 0 ? R / factor : R;
  const aportes = base.aportes.map((a): AporteSimulado => {
    const v = (a.parte / partes) * sale;
    const rendimientos = Math.round(v * a.rend);
    const sinRetenciones = yaCumplio(a.faltaBeneficio);
    return {
      fecha: a.fecha,
      capital: Math.round(v) - rendimientos,
      rendimientos,
      retencion: sinRetenciones ? 0 : Math.round(RETENCION_RENDIMIENTOS * rendimientos),
      contingente: sinRetenciones ? 0 : Math.round(v * a.rc),
      comision: Math.round(v * base.comision),
      faltaBeneficio: a.faltaBeneficio,
      faltaPermanencia: a.faltaPermanencia ?? null,
    };
  });
  const suma = (f: (a: AporteSimulado) => number): number => aportes.reduce((s, a) => s + f(a), 0);
  const contingente = suma((a) => a.contingente);
  const retencion = suma((a) => a.retencion);
  const comision = suma((a) => a.comision);
  const totalCargos = contingente + retencion + comision;
  const totalDebito = R + totalCargos;
  // El redondeo de cada aporte se ajusta en el capital del último, para que lo que sale cuadre al peso
  const ultimo = aportes.length - 1;
  if (ultimo >= 0) {
    const resto = totalDebito - suma((a) => a.capital + a.rendimientos);
    aportes[ultimo] = { ...aportes[ultimo], capital: aportes[ultimo].capital + resto };
  }
  return {
    contrato, valor: R, fechaEfectiva,
    capital: suma((a) => a.capital), rendimientos: suma((a) => a.rendimientos),
    contingente, retencion, comision, totalCargos, totalDebito, aportes,
  };
}

/** Lo que responde la simulación de Skandia para un contrato: sus cifras o, si no responde, el error. */
export function respuestaSimulacion(c: Contrato, valor: number): EstadoSimulacion {
  if (!c.simulacion || c.simulacion === 'sin-respuesta') return { estado: 'error' };
  return { estado: 'ok', datos: simulacionDe(c.id, c.simulacion, valor) };
}

/**
 * El cálculo con las cifras de la simulación: lo que recibe, las dos retenciones, la comisión y lo que sale del contrato,
 * más el 4×1000 estimado sobre lo que recibe. Del estimado quedan los tramos de los aportes.
 */
export function conOficial(k: Calculo, o: SimulacionOficial): Calculo {
  const g = Math.round(o.valor * GMF);
  return {
    ...k, R: o.valor, g, rcA: o.contingente, rrA: o.retencion, com: o.comision, D: o.totalDebito + g, cubre: true,
    oficial: o,
  };
}

/** De dónde salen las cifras de un retiro: de la simulación, mientras carga o el estimado (porque falló o no aplica). */
export function fuenteCifras(k: Calculo | null, estado: EstadoSimulacion | null): FuenteCifras {
  if (k?.oficial) return { tipo: 'skandia', fechaEfectiva: k.oficial.fechaEfectiva };
  if (estado?.estado === 'cargando') return { tipo: 'cargando' };
  return { tipo: 'estimado', porque: estado?.estado === 'error' ? 'error' : 'no-aplica' };
}

/** Línea de la fuente debajo de las cifras; null si no aplica (condición especial u otro producto). */
export function lineaFuente(f: FuenteCifras): string | null {
  switch (f.tipo) {
    case 'skandia':
      return TEXTOS_SIMULACION.deSkandia(fechaConAnio(deIso(f.fechaEfectiva)));
    case 'cargando':
      return TEXTOS_SIMULACION.simulando;
    default:
      return f.porque === 'error' ? TEXTOS_SIMULACION.noRespondio : null;
  }
}

/** `{ 114, 3 }` → «114 meses y 3 días»; `{ 0, 0 }` → «Cumplido». */
export function textoPlazo(p: Plazo): string {
  const partes = [
    p.meses > 0 ? TEXTOS_SIMULACION.meses(p.meses) : null,
    p.dias > 0 ? TEXTOS_SIMULACION.dias(p.dias) : null,
  ].filter((x): x is string => x !== null);
  return partes.length ? partes.join(' y ') : TEXTOS_SIMULACION.cumplido;
}

/** Aún no cumple y le faltan `meses` o menos. */
const enLaVentana = (p: Plazo, meses: number): boolean =>
  !yaCumplio(p) && (p.meses < meses || (p.meses === meses && p.dias === 0));

/**
 * Los aportes que toca el retiro y cumplen el beneficio tributario o la permanencia en `meses` o menos, del que cumple
 * primero al último.
 */
export function porCumplir(o: SimulacionOficial, meses: number = MESES_POR_CUMPLIR): AportePorCumplir[] {
  const out: AportePorCumplir[] = [];
  for (const a of o.aportes) {
    if (a.faltaBeneficio && enLaVentana(a.faltaBeneficio, meses)) out.push({ aporte: a, tipo: 'beneficio', plazo: a.faltaBeneficio });
    if (a.faltaPermanencia && enLaVentana(a.faltaPermanencia, meses))
      out.push({ aporte: a, tipo: 'permanencia', plazo: a.faltaPermanencia });
  }
  return out.sort((x, y) => x.plazo.meses - y.plazo.meses || x.plazo.dias - y.plazo.dias);
}

/** Línea del aviso «Aportes que cumplen pronto». */
export function lineaPorCumplir(x: AportePorCumplir): string {
  const fecha = fechaConAnio(deIso(x.aporte.fecha));
  return x.tipo === 'beneficio'
    ? TEXTOS_SIMULACION.prontoBeneficio(fecha, textoPlazo(x.plazo), pesos(x.aporte.contingente))
    : TEXTOS_SIMULACION.prontoPermanencia(fecha, textoPlazo(x.plazo));
}

/** Lo que queda de las cifras de un retiro en el registro del cierre (sin el detalle por aporte). */
export function registroCifras(k: Calculo): RegistroCifras {
  return {
    fuente: k.oficial ? 'skandia' : 'estimado',
    fechaEfectiva: k.oficial?.fechaEfectiva ?? null,
    recibe: k.R, contingente: k.rcA, retencion: k.rrA, comision: k.com, gmf: k.g, total: k.D,
  };
}

/** Valor de la fila «Cifras del retiro» del resumen: la simulación con su fecha efectiva o «Estimado». */
export function textoRegistro(r: RegistroCifras | null | undefined): string {
  return r?.fuente === 'skandia' && r.fechaEfectiva
    ? TEXTOS_SIMULACION.cifrasSkandia(fechaConAnio(deIso(r.fechaEfectiva)))
    : TEXTOS_SIMULACION.cifrasEstimado;
}
