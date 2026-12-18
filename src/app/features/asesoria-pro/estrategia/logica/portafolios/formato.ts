const pesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});
const pct = new Intl.NumberFormat('es-CO', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const num = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const fecha = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const mes = new Intl.DateTimeFormat('es-CO', { month: 'short', year: '2-digit', timeZone: 'UTC' });

export const fmtPesos = (v: number | null) => (v === null ? '—' : pesos.format(v));
const pesos2 = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
/** Valor de la unidad en pesos con dos decimales: 18234.554 → "$ 18.234,55" */
export const fmtValorUnidad = (v: number | null) => (v === null ? '—' : pesos2.format(v));
/** Unidades con dos decimales: 685.514 → "685,51" */
export const fmtUnidades = (v: number | null) => (v === null ? '—' : num.format(v));

/** $223,1 M · $850 mil */
export function fmtPesosCorto(v: number | null): string {
  if (v === null) return '—';
  const a = Math.abs(v);
  const s = v < 0 ? '−' : '';
  if (a >= 1e9)
    return `${s}$${(a / 1e9).toLocaleString('es-CO', { maximumFractionDigits: 1 })} mil M`;
  if (a >= 1e6) return `${s}$${(a / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`;
  if (a >= 1e3) return `${s}$${Math.round(a / 1e3).toLocaleString('es-CO')} mil`;
  return `${s}$${Math.round(a)}`;
}

export const fmtPct = (v: number | null) => (v === null ? '—' : pct.format(v));
export const fmtPctSigno = (v: number | null) =>
  v === null ? '—' : `${v > 0 ? '+' : ''}${pct.format(v)}`;
const pct2 = new Intl.NumberFormat('es-CO', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
/** La TIR se muestra con dos decimales: 0.0898 → "+8,98 %" */
export const fmtTir = (v: number | null) =>
  v === null ? '—' : `${v > 0 ? '+' : ''}${pct2.format(v)}`;
/** Una TIR en tasa efectiva anual: 0.07 → "+7,00 % EA" */
export const fmtTirEA = (v: number | null) => (v === null ? '—' : `${fmtTir(v)} EA`);
/** Una tasa efectiva anual sin signo si es positiva, como la inflación: 0.0416 → "4,16 % EA" */
export const fmtTasaEA = (v: number | null) =>
  v === null ? '—' : `${v < 0 ? '−' : ''}${pct2.format(Math.abs(v))} EA`;
/** Lo que se le ganó a la inflación cada año: 0.0273 → "IPC + 2,73"; −0.013 → "IPC − 1,30" */
export const fmtSobreIpc = (v: number | null) =>
  v === null ? '—' : `IPC ${v < 0 ? '−' : '+'} ${num.format(Math.abs(v) * 100)}`;
export const fmtNumero = (v: number) => num.format(v);
export const fmtFecha = (f: string) => fecha.format(new Date(`${f}T00:00:00Z`));
export const fmtMes = (f: string) => mes.format(new Date(`${f}T00:00:00Z`));
const pctEntero = new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 0 });
export const fmtPctEntero = (v: number | null) => (v === null ? '—' : pctEntero.format(v));
