// La TIR ficticia que entrega «Contigo» en los puntos de cada portafolio: la tasa efectiva anual que lleva a cero el
// valor presente de los flujos del periodo (el saldo inicial y los aportes entran, los retiros y el saldo final salen),
// con días calendario sobre 365. Es la cifra del servidor ficticio: el journey nunca la calcula.
import { diasEntre } from './calendario';

/** Un flujo desde el cliente: negativo lo que entra al portafolio (saldo inicial, aportes), positivo lo que sale */
export interface FlujoTir {
  fecha: string;
  monto: number;
}

/** TIR efectiva anual en % (2 decimales); null si no hay cambio de signo o el periodo no tiene días */
export function tirAnual(flujos: readonly FlujoTir[]): number | null {
  if (flujos.length < 2) return null;
  const ordenados = [...flujos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const t0 = ordenados[0].fecha;
  const tramos = ordenados.map((f) => ({ t: diasEntre(t0, f.fecha) / 365, m: f.monto }));
  if (!(tramos[tramos.length - 1].t > 0)) return null;
  const vpn = (r: number) => tramos.reduce((s, x) => s + x.m * Math.pow(1 + r, -x.t), 0);
  let bajo = -0.9999;
  let alto = 50;
  let fBajo = vpn(bajo);
  if (fBajo * vpn(alto) > 0) return null;
  for (let k = 0; k < 200; k++) {
    const medio = (bajo + alto) / 2;
    const f = vpn(medio);
    if (f * fBajo > 0) {
      bajo = medio;
      fBajo = f;
    } else alto = medio;
  }
  return Math.round(((bajo + alto) / 2) * 10_000) / 100;
}
