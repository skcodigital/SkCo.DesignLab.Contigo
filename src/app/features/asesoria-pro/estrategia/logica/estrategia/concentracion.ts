// Concentración del portafolio del cliente: cuánto pesa el portafolio más grande y los tres más grandes, y el emisor
// que más pesa sumando las principales inversiones de las fichas de cada portafolio. Las fichas solo publican las
// principales inversiones: el peso de un emisor es «al menos» ese. Sin dependencias de la interfaz.
import type { InversionPrincipal } from '../../interfaces/ficha-tecnica';
import { normal } from '../portafolios/ficha-tecnica';
import type { PosicionCliente } from '../../interfaces/estrategia';
import { saldosPorPortafolio, totalDe } from './posiciones';

export interface Concentracion {
  total: number;
  portafolios: number;
  /** Fracción del saldo (0,42 = 42 %) */
  mayor: { id: string; nombre: string; pct: number } | null;
  /** Fracción del saldo en los tres portafolios más grandes (null con tres o menos) */
  tresMayores: number | null;
  /** El emisor que más pesa, como fracción del saldo total (al menos), y en qué portafolios está */
  emisor: { emisor: string; pct: number; portafolios: string[] } | null;
  /** Fracción del saldo cuyos portafolios no tienen las principales inversiones en su ficha */
  sinEmisores: number;
}

export function concentracionDe(
  posiciones: readonly PosicionCliente[],
  principales: ReadonlyMap<string, readonly InversionPrincipal[]>,
): Concentracion {
  const total = totalDe(posiciones);
  const saldos = saldosPorPortafolio(posiciones);
  const vacio: Concentracion = {
    total,
    portafolios: saldos.length,
    mayor: null,
    tresMayores: null,
    emisor: null,
    sinEmisores: 0,
  };
  if (!(total > 0) || !saldos.length) return vacio;
  const mayor = saldos[0]!;
  const emisores = new Map<string, { emisor: string; valor: number; portafolios: Set<string> }>();
  let sinEmisores = 0;
  for (const s of saldos) {
    const filas = principales.get(s.id) ?? [];
    if (!filas.length) {
      sinEmisores += s.saldo;
      continue;
    }
    for (const f of filas) {
      if (f.menor || !(f.pct > 0)) continue;
      const k = normal(f.emisor).replace(/[.,]/g, '').replace(/\s+/g, ' ');
      const e = emisores.get(k) ?? { emisor: f.emisor, valor: 0, portafolios: new Set<string>() };
      e.valor += (s.saldo * f.pct) / 100;
      e.portafolios.add(s.nombre);
      emisores.set(k, e);
    }
  }
  const top = [...emisores.values()].sort((a, b) => b.valor - a.valor)[0];
  return {
    total,
    portafolios: saldos.length,
    mayor: { id: mayor.id, nombre: mayor.nombre, pct: mayor.saldo / total },
    tresMayores:
      saldos.length > 3 ? saldos.slice(0, 3).reduce((t, s) => t + s.saldo, 0) / total : null,
    emisor: top
      ? { emisor: top.emisor, pct: top.valor / total, portafolios: [...top.portafolios] }
      : null,
    sinEmisores: sinEmisores / total,
  };
}
