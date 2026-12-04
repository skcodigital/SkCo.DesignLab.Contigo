// Cálculos de la pestaña «Resumen» de Mis clientes. Funciones puras sobre los datos de ejemplo.
import { TOTAL_CLIENTES } from '@features/mis-clientes/data/mis-clientes.mock';
import { NUEVOS_MES, PERDIDOS_MES } from '@features/mis-clientes/data/resumen.mock';
import { historico } from '@features/mis-clientes/utils/proyeccion';

export type Anio = 2025 | 2026;

/**
 * Saldo administrado (AUM) al cierre de cada mes de 2025 y 2026. Sale del mismo histórico que la
 * proyección, así la línea anual y la proyección cuentan la misma historia (diciembre 2026 = hoy).
 */
export function aumMensual(): Readonly<Record<Anio, number[]>> {
  const serie = historico(23);
  return { 2025: serie.slice(0, 12), 2026: serie.slice(12) };
}

/** Clientes en la cartera al cierre de cada mes, reconstruidos hacia atrás desde hoy con nuevos y perdidos. */
export function clientesMensual(): Readonly<Record<Anio, number[]>> {
  const nuevos = [...NUEVOS_MES[2025], ...NUEVOS_MES[2026]];
  const perdidos = [...PERDIDOS_MES[2025], ...PERDIDOS_MES[2026]];
  const out = new Array<number>(24);
  out[23] = TOTAL_CLIENTES;
  for (let i = 22; i >= 0; i--) out[i] = out[i + 1] - (nuevos[i + 1] - perdidos[i + 1]);
  return { 2025: out.slice(0, 12), 2026: out.slice(12) };
}

/** Valor del mes anterior (enero mira diciembre del año pasado) o del mismo mes del año pasado. */
export function valorComparado(serie: Readonly<Record<Anio, readonly number[]>>, mes: number, contra: 'anterior' | 'anio'): number {
  if (contra === 'anio') return serie[2025][mes];
  return mes === 0 ? serie[2025][11] : serie[2026][mes - 1];
}

/** «1.50» → «1,5»; «2.00» → «2»; «10» → «10» (solo quita ceros de la parte decimal). */
function sinCerosFinales(txt: string): string {
  return (txt.includes('.') ? txt.replace(/0+$/, '').replace(/\.$/, '') : txt).replace('.', ',');
}

/** Variación porcentual de `actual` frente a `base`. */
export function variacionPct(actual: number, base: number): number {
  return base === 0 ? 0 : ((actual - base) / base) * 100;
}

/** «+0,04%» / «+3,2%» / «−11%»: más decimales cuanto más pequeña es la variación, para que no salga «0%». */
export function pctTexto(v: number): string {
  const abs = Math.abs(v);
  const dec = abs < 1 ? 2 : abs < 10 ? 1 : 0;
  const n = sinCerosFinales(abs.toFixed(dec));
  return (v > 0 ? '+' : v < 0 ? '−' : '') + n + '%';
}

/** Cifras de dinero cortas para gráficas: «$ 1,21 billones», «$ 9,6 mil M», «$ 840 M». */
export function cifraCorta(valor: number): string {
  const f = (n: number, dec: number) => sinCerosFinales(n.toFixed(dec));
  if (valor >= 1e12) return `$ ${f(valor / 1e12, 2)} billones`;
  if (valor >= 1e9) return `$ ${f(valor / 1e9, 1)} mil M`;
  if (valor >= 1e6) return `$ ${Math.round(valor / 1e6)} M`;
  return '$ ' + Math.round(valor).toLocaleString('es-CO').replace(/,/g, '.');
}
