// Proyección del saldo administrado de la cartera con y sin seguimiento del asesor.
// Modelo ilustrativo y explicable: parte de los aportes y retiros promedio de los últimos 12 meses
// y ajusta cada flujo según el escenario. Datos de ejemplo.

export type Escenario = 'con' | 'sin';
export type Horizonte = 3 | 6 | 12;

/** Base de la cartera: saldo de hoy y flujos mensuales promedio de los últimos 12 meses. */
export const BASE_CARTERA = {
  saldo: 1.21e12,
  aportesMes: 21e9,
  retirosMes: 17e9,
  /** Rendimiento mensual promedio de los fondos. */
  rendimientoMes: 0.006,
  /** Clientes con retiro, traslado o queja (oportunidad «Retención»). */
  clientesEnRiesgo: 49,
  /** Clientes con un solo producto (oportunidad «Cross-sell»). */
  clientesUnProducto: 25124,
} as const;

/** Cómo cambia cada flujo frente al promedio histórico en cada escenario. */
export const SUPUESTOS: Readonly<
  Record<Escenario, { aportes: number; retiros: number; fuga: number; ventaCruzada: number }>
> = {
  /** Con seguimiento: se evitan retiros de clientes en riesgo y suben los aportes. */
  con: { aportes: 1.12, retiros: 0.65, fuga: 0.22, ventaCruzada: 0.02 },
  /** Sin seguimiento: se concretan más retiros y bajan los aportes. */
  sin: { aportes: 0.92, retiros: 1.3, fuga: 0.63, ventaCruzada: 0.005 },
};

/** Saldo mes a mes desde hoy (posición 0) hasta el horizonte. */
export function proyectar(meses: number, esc: Escenario, base = BASE_CARTERA): number[] {
  const s = SUPUESTOS[esc];
  const out: number[] = [base.saldo];
  for (let i = 0; i < meses; i++) {
    const prev = out[out.length - 1];
    out.push(prev * (1 + base.rendimientoMes) + base.aportesMes * s.aportes - base.retirosMes * s.retiros);
  }
  return out;
}

/** Variaciones de ejemplo de los cierres pasados (miles de millones), para que el histórico no sea una recta. */
const RUIDO = [-3, 2, -1, 4, -2];

/** Cierres de los últimos `meses` meses que terminan en el saldo de hoy (flujo histórico promedio). */
export function historico(meses = 6, base = BASE_CARTERA): number[] {
  const out: number[] = [base.saldo];
  for (let i = 0; i < meses; i++) {
    const sig = out[0];
    const prev = (sig - (base.aportesMes - base.retirosMes)) / (1 + base.rendimientoMes);
    out.unshift(prev + (RUIDO[i % RUIDO.length] ?? 0) * 1e9);
  }
  out[out.length - 1] = base.saldo;
  return out;
}

/** Clientes en riesgo que se irían y productos nuevos por venta cruzada, en cada escenario. */
export function impactoClientes(esc: Escenario, base = BASE_CARTERA): { perdidos: number; retenidos: number; nuevosProductos: number } {
  const s = SUPUESTOS[esc];
  const perdidos = Math.round(base.clientesEnRiesgo * s.fuga);
  return {
    perdidos,
    retenidos: base.clientesEnRiesgo - perdidos,
    nuevosProductos: Math.round(base.clientesUnProducto * s.ventaCruzada),
  };
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Etiqueta de mes relativo a hoy: (dic 2026, -1) → «nov 26». */
export function mesRelativo(hoy: Date, desplazamiento: number): string {
  const d = new Date(hoy.getFullYear(), hoy.getMonth() + desplazamiento, 1);
  return `${MESES[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
}
