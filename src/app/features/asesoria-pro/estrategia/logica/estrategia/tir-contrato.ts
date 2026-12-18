// La TIR de los últimos 12 meses de cada contrato en las fichas de Situación, con la regla de la TIR de contrato de
// Monitor: con un solo portafolio, la TIR que entrega Contigo para ese portafolio; con varios, la que se calcula con los
// saldos, aportes y retiros de todos ellos (tirCalculada de Monitor). Nunca es un promedio de las TIR de sus
// portafolios: un promedio ponderado por saldo no es la rentabilidad del contrato. Sin dependencias de la interfaz.
import type { PortafolioContigo } from '../../interfaces/contigo';

export type FuenteTir = 'contigo' | 'calculada';

export interface TirContrato {
  /** TIR efectiva anual en %; null si no se puede saber */
  tir: number | null;
  fuente: FuenteTir | null;
}

/** La ayuda de la TIR en la ficha: de dónde sale, como en Monitor */
export const AYUDA_TIR_CONTRATO: Record<FuenteTir, string> = {
  contigo:
    'TIR de los últimos 12 meses del contrato, la que entrega Contigo, como en Monitor. La rentabilidad pasada no garantiza rentabilidades futuras.',
  calculada:
    'TIR de los últimos 12 meses del contrato, calculada con los saldos diarios de Contigo de sus portafolios, como en Monitor. La rentabilidad pasada no garantiza rentabilidades futuras.',
};

interface Flujo {
  fecha: string;
  monto: number;
}

const DIA = 86_400_000;

/**
 * La TIR del contrato con sus portafolios del periodo (los puntos de Contigo de ese contrato solo). Con varios, los
 * flujos del contrato: lo que tenía el primer día y cada aporte entran, cada retiro y lo que tiene al final salen. Sin
 * los aportes y retiros de un portafolio que los tuvo, no se calcula.
 */
export function tirDeContrato(portafolios: readonly PortafolioContigo[]): TirContrato {
  const ps = portafolios.filter((p) => p.serie.length);
  if (ps.length === 1) {
    const tir = ps[0].tirPct;
    return { tir, fuente: tir === null ? null : 'contigo' };
  }
  const tir = ps.length ? xirr(flujosDelContrato(ps)) : null;
  return { tir, fuente: tir === null ? null : 'calculada' };
}

function flujosDelContrato(ps: readonly PortafolioContigo[]): Flujo[] {
  const fin = ps.map((p) => p.serie[p.serie.length - 1].fecha).sort()[ps.length - 1];
  const flujos: Flujo[] = [];
  let saldoFinal = 0;
  for (const p of ps) {
    const conFlujos = (p.aportes ?? 0) > 0 || (p.retiros ?? 0) > 0;
    if (conFlujos && !p.movimientos) return [];
    const primero = p.serie[0];
    const ultimo = p.serie[p.serie.length - 1];
    flujos.push({ fecha: primero.fecha, monto: -(p.saldoInicial ?? primero.saldo ?? 0) });
    for (const m of p.movimientos ?? [])
      flujos.push({ fecha: m.fecha, monto: m.tipo === 'aporte' ? -m.monto : m.monto });
    const saldo = p.saldoFinal ?? ultimo.saldo ?? 0;
    if (ultimo.fecha === fin) saldoFinal += saldo;
    else flujos.push({ fecha: ultimo.fecha, monto: saldo });
  }
  flujos.push({ fecha: fin, monto: saldoFinal });
  return flujos;
}

/** Tasa efectiva anual en % que lleva a cero el valor presente de los flujos (días calendario sobre 365) */
export function xirr(flujos: readonly Flujo[]): number | null {
  const f = flujos.filter((x) => x.monto !== 0);
  if (f.length < 2 || !f.some((x) => x.monto > 0) || !f.some((x) => x.monto < 0)) return null;
  const t0 = Math.min(...f.map((x) => Date.parse(x.fecha)));
  const anios = f.map((x) => (Date.parse(x.fecha) - t0) / (365 * DIA));
  if (!(Math.max(...anios) > 0)) return null;
  const vpn = (r: number) => f.reduce((s, x, i) => s + x.monto / Math.pow(1 + r, anios[i]), 0);
  let bajo = -0.9999;
  let alto = 10;
  let vBajo = vpn(bajo);
  if (vBajo * vpn(alto) > 0) return null;
  for (let i = 0; i < 200; i++) {
    const medio = (bajo + alto) / 2;
    const v = vpn(medio);
    if (v * vBajo > 0) {
      bajo = medio;
      vBajo = v;
    } else alto = medio;
  }
  return ((bajo + alto) / 2) * 100;
}
