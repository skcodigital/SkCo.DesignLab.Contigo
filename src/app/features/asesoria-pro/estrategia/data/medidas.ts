// Las medidas de una serie de valor de unidad que comparten las fichas y las métricas: variación entre dos días,
// rentabilidad efectiva anual y volatilidad anualizada (desviación de los retornos logarítmicos diarios × √252).
import { calendarioHistoria, diasEntre } from './calendario';
import { SerieFondo, valorEnIndice } from './series';

/** Variación del valor entre dos índices del calendario, en fracción (null si alguno no tiene valor) */
export function variacionEntre(s: SerieFondo, a: number, b: number): number | null {
  if (a < 0 || b <= a) return null;
  const v0 = valorEnIndice(s, a);
  const v1 = valorEnIndice(s, b);
  return v0 === null || v1 === null || v0 <= 0 ? null : v1 / v0 - 1;
}

/** La variación llevada a efectiva anual (días calendario entre los dos índices), en fracción */
export function efectivaAnual(variacion: number, a: number, b: number): number {
  const c = calendarioHistoria();
  const dias = Math.max(1, diasEntre(c[a], c[b]));
  return (1 + variacion) ** (365 / dias) - 1;
}

/** Volatilidad anualizada de los retornos diarios entre dos índices, en fracción (null con menos de 5 retornos) */
export function volatilidadAnual(s: SerieFondo, a: number, b: number): number | null {
  const desde = Math.max(a, s.inicio);
  if (b - desde < 5) return null;
  let suma = 0;
  let suma2 = 0;
  let n = 0;
  for (let i = desde + 1; i <= b; i++) {
    const v0 = valorEnIndice(s, i - 1);
    const v1 = valorEnIndice(s, i);
    if (v0 === null || v1 === null) continue;
    const r = Math.log(v1 / v0);
    suma += r;
    suma2 += r * r;
    n++;
  }
  if (n < 5) return null;
  const media = suma / n;
  return Math.sqrt(Math.max(0, (suma2 - n * media * media) / (n - 1)) * 252);
}
