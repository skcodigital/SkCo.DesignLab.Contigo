// Valor de unidad diario de cada portafolio del catálogo, desde su inicio de operaciones (como pronto, el 2 de enero de
// 2012) hasta el último día hábil: rentabilidad de fondo + cargas sobre los factores de mercado + ruido propio, y al
// final se escala para terminar en el valor de unidad de hoy del catálogo. Es la misma unidad para todos: los puntos de
// cada contrato (puntosFicticios), la gráfica histórica (fondosFicticios) y las fichas. Se genera una vez y se memoriza.
import { Seccion } from '../interfaces/seccion';
import { aleatorio, normalDe, redondear, semilla } from './azar';
import {
  ULTIMO_DIA_HABIL,
  calendarioHistoria,
  indiceDesde,
  indiceHasta,
  sumarMeses,
} from './calendario';
import { portafolioDe } from './catalogo.mock';
import { FACTORES, choquesFactores } from './factores';

export interface SerieFondo {
  /** Índice del primer día en el calendario de la historia */
  inicio: number;
  /** Valor de unidad de cada día desde `inicio` hasta el último día hábil */
  valores: Float64Array;
}

const memoria = new Map<string, SerieFondo | null>();

/** Reparte en el último año la diferencia para que su variación sea `pct` (sin tocar el ruido de cada día) */
function inclinarUltimoAnio(logs: Float64Array, inicio: number, pct: number): void {
  const a = indiceHasta(sumarMeses(ULTIMO_DIA_HABIL, -12)) - inicio;
  const b = logs.length - 1;
  if (a < 0 || b <= a) return;
  const falta = Math.log(1 + pct / 100) - (logs[b] - logs[a]);
  for (let k = a + 1; k <= b; k++) logs[k] += (falta * (k - a)) / (b - a);
}

function generar(id: string): SerieFondo | null {
  const p = portafolioDe(id);
  if (!p) return null;
  const choques = choquesFactores();
  const n = calendarioHistoria().length;
  const inicio = indiceDesde(p.inicio);
  if (inicio >= n) return null;
  const z = normalDe(aleatorio(semilla(`fondo:${p.id}`)));
  const deriva = Math.log(1 + p.rentabilidad) / 252;
  const propia = p.propia * Math.sqrt(1 / 252);
  const logs = new Float64Array(n - inicio);
  for (let i = inicio + 1; i < n; i++) {
    let r = deriva + propia * z();
    for (const f of FACTORES) {
      const carga = p.cargas[f];
      if (carga) r += carga * choques[f][i];
    }
    logs[i - inicio] = logs[i - inicio - 1] + r;
  }
  if (p.ultimoAnio !== undefined) inclinarUltimoAnio(logs, inicio, p.ultimoAnio);
  const fin = logs[logs.length - 1];
  const valores = logs.map((l) => p.valorHoy * Math.exp(l - fin));
  return { inicio, valores };
}

/** La serie de valor de unidad de un portafolio del catálogo (null si no está) */
export function serieFondo(id: string): SerieFondo | null {
  const clave = id.trim().toUpperCase();
  if (!memoria.has(clave)) memoria.set(clave, generar(clave));
  return memoria.get(clave) ?? null;
}

/** Valor de unidad en el índice `i` del calendario (null antes del inicio del portafolio) */
export function valorEnIndice(s: SerieFondo, i: number): number | null {
  const k = i - s.inicio;
  return k >= 0 && k < s.valores.length ? s.valores[k] : null;
}

/** El valor de unidad vigente en una fecha: el del último día hábil en o antes de ella */
export function valorEn(id: string, fecha: string): number | null {
  const s = serieFondo(id);
  return s ? valorEnIndice(s, indiceHasta(fecha)) : null;
}

/** Los puntos de un portafolio entre dos fechas (días hábiles con valor) */
export function puntosFondo(
  id: string,
  desde: string,
  hasta: string,
): { fecha: string; valor: number }[] {
  const s = serieFondo(id);
  if (!s) return [];
  const calendario = calendarioHistoria();
  const a = Math.max(s.inicio, indiceDesde(desde));
  const b = indiceHasta(hasta);
  const salida: { fecha: string; valor: number }[] = [];
  for (let i = a; i <= b; i++) {
    const v = valorEnIndice(s, i);
    if (v !== null) salida.push({ fecha: calendario[i], valor: redondear(v, 6) });
  }
  return salida;
}

/**
 * El valor de unidad del portafolio solo (la gráfica histórica): cada id del catálogo con sus días hábiles en el rango.
 * Un id que no está en el catálogo no vuelve; sin ninguno, «sin-datos».
 */
export function fondosFicticios(
  ids: string[],
  desde: string,
  hasta: string,
): Seccion<Record<string, { fecha: string; valor: number }[]>> {
  const datos: Record<string, { fecha: string; valor: number }[]> = {};
  for (const id of ids) {
    const puntos = puntosFondo(id, desde, hasta);
    if (puntos.length) datos[id] = puntos;
  }
  return Object.keys(datos).length
    ? { estado: 'ok', datos }
    : { estado: 'sin-datos', motivo: 'vacio' };
}
