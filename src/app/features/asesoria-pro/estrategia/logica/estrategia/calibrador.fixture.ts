// Solo para pruebas: valores de unidad inventados con los que se prueba el calibrador
import type { Punto } from './historico';

// Series ficticias de tres años en días hábiles: un factor común de mercado más ruido propio, con números
// pseudoaleatorios fijos para que la prueba siempre dé lo mismo
export function seriesFicticias(): Record<string, Punto[]> {
  let semilla = 7;
  const azar = () => {
    semilla = (semilla * 1_103_515_245 + 12_345) % 2_147_483_648;
    return semilla / 2_147_483_648 - 0.5;
  };
  const vol: Record<string, number> = { LIQ: 0.006, RF: 0.035, ACC: 0.15, TEC: 0.26, CAT1: 0.02 };
  const salida: Record<string, Punto[]> = Object.fromEntries(
    Object.keys(vol).map((id) => [id, []]),
  );
  const valor: Record<string, number> = Object.fromEntries(Object.keys(vol).map((id) => [id, 100]));
  const dia = new Date(Date.UTC(2023, 11, 1));
  while (dia < new Date(Date.UTC(2026, 11, 1))) {
    dia.setUTCDate(dia.getUTCDate() + 1);
    if (dia.getUTCDay() === 0 || dia.getUTCDay() === 6) continue;
    const mercado = azar();
    for (const [id, v] of Object.entries(vol)) {
      const diaria = (v / Math.sqrt(252)) * Math.sqrt(12);
      valor[id]! *= 1 + 0.0002 + diaria * (0.6 * mercado + 0.4 * azar());
      salida[id]!.push({ fecha: dia.toISOString().slice(0, 10), valor: valor[id]! });
    }
  }
  return salida;
}
