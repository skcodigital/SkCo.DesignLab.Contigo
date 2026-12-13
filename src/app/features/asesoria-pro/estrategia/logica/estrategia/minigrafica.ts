// Lógica de la minigráfica del valor de unidad de un portafolio en el periodo (Minigrafica de Wealth Navigator, 1 de
// diciembre de 2026): solo la forma, sin ejes, para leer de un vistazo cómo se movió. Verde si terminó arriba de donde
// empezó; rojo si terminó abajo. La cifra va al lado, en texto; la gráfica completa está en el detalle del portafolio.
import type { PuntoUnidad } from './desempeno';

export const ANCHO_MINIGRAFICA = 72;
export const ALTO_MINIGRAFICA = 22;

/** Los puntos del polyline y su color; null con menos de dos puntos (se muestra «—») */
export function minigrafica(
  serie: readonly PuntoUnidad[],
  ancho = ANCHO_MINIGRAFICA,
  alto = ALTO_MINIGRAFICA,
): { puntos: string; baja: boolean; color: string; viewBox: string } | null {
  if (serie.length < 2) return null;
  const valores = serie.map((p) => p.valor);
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const rango = max - min || 1;
  const pad = 2;
  const puntos = valores
    .map((v, i) => {
      const x = pad + (i / (valores.length - 1)) * (ancho - 2 * pad);
      const y = pad + (1 - (v - min) / rango) * (alto - 2 * pad);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const baja = valores.at(-1)! < valores[0]!;
  return {
    puntos,
    baja,
    color: baja ? 'var(--destructive)' : 'var(--primary)',
    viewBox: `0 0 ${ancho} ${alto}`,
  };
}
