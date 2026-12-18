// Simulador de consolidación de deuda: mismas fórmulas que staging de Contigo.
// Las tasas se manejan como porcentaje E.A. (14 = 14 % E.A.) y el plazo en meses.

export interface Deuda {
  readonly id: number;
  readonly nombre: string;
  readonly monto: number;
  /** Tasa efectiva anual en porcentaje: 14 = 14 % E.A. */
  readonly tasa: number;
  /** Plazo en meses. */
  readonly plazo: number;
}

export interface ResumenDeudas {
  readonly montoTotal: number;
  /** Tasa E.A. ponderada por monto, en porcentaje. */
  readonly tasaPonderada: number;
  /** Promedio simple de los plazos, en meses. */
  readonly plazoPromedio: number;
  readonly cuotaTotal: number;
  readonly interesesTotales: number;
}

/** Tasa mensual equivalente a una E.A.: (1 + EA)^(1/12) − 1. */
export function tasaMensual(tasaEa: number): number {
  return Math.pow(1 + tasaEa / 100, 1 / 12) - 1;
}

/** Cuota mensual fija (sistema francés) con la tasa mensual equivalente. */
export function cuotaMensual(monto: number, tasaEa: number, plazo: number): number {
  if (monto <= 0 || plazo <= 0) return 0;
  const i = tasaMensual(tasaEa);
  if (i === 0) return monto / plazo;
  return (monto * i) / (1 - Math.pow(1 + i, -plazo));
}

/** Intereses causados sobre el monto durante el plazo: monto × ((1 + EA)^(plazo/12) − 1). */
export function interesesTotales(monto: number, tasaEa: number, plazo: number): number {
  if (monto <= 0 || plazo <= 0) return 0;
  return monto * (Math.pow(1 + tasaEa / 100, plazo / 12) - 1);
}

/** Participación de una deuda en el total, en porcentaje. */
export function participacion(monto: number, total: number): number {
  return total > 0 ? (monto / total) * 100 : 0;
}

export function resumirDeudas(deudas: readonly Deuda[]): ResumenDeudas {
  const montoTotal = deudas.reduce((s, d) => s + Math.max(d.monto, 0), 0);
  const tasaPonderada = montoTotal > 0 ? deudas.reduce((s, d) => s + Math.max(d.monto, 0) * d.tasa, 0) / montoTotal : 0;
  const plazoPromedio = deudas.length ? deudas.reduce((s, d) => s + d.plazo, 0) / deudas.length : 0;
  return {
    montoTotal,
    tasaPonderada,
    plazoPromedio,
    cuotaTotal: deudas.reduce((s, d) => s + cuotaMensual(d.monto, d.tasa, d.plazo), 0),
    interesesTotales: deudas.reduce((s, d) => s + interesesTotales(d.monto, d.tasa, d.plazo), 0),
  };
}

/** «$ 1.340.988»: pesos con punto de miles, sin decimales. */
export function pesos(valor: number): string {
  return '$ ' + Math.round(valor).toLocaleString('es-CO').replace(/,/g, '.');
}

/** Porcentaje con coma decimal: (25.163, 2) → «25,16%». */
export function porcentaje(valor: number, decimales = 0): string {
  return valor.toFixed(decimales).replace('.', ',') + '%';
}

/** Lee un monto escrito con puntos, signo o espacios: «$ 15.000.000» → 15000000. */
export function leerMonto(texto: string): number {
  const digitos = texto.replace(/\D/g, '');
  return digitos ? Number(digitos) : 0;
}

/** Lee una tasa con coma o punto decimal: «16,79» → 16.79. */
export function leerTasa(texto: string): number {
  const n = Number(texto.replace(/[^\d.,]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}
