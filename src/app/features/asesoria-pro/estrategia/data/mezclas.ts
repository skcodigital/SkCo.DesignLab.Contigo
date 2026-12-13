// Las seis mezclas Invested del journey, con la composición del asistente de Recomendación profesional
// (`recomendacion/data/inversion.ts`) pasada a los ids del catálogo por su nombre público (`recomendacion/data/fondos.ts`)
// y los mismos ids del Monitor del DesignLab (1 Cauta … 6 Audaz). Su valor de unidad se arma con el de sus portafolios,
// rebalanceado cada día a los pesos, desde que existen todos, y termina en el valor de hoy que muestra el Monitor.
import { COMPOSICION_MEZCLAS, MezclaId } from '@features/recomendacion/data/inversion';
import { FONDOS_FVP } from '@features/recomendacion/data/fondos';
import { calendarioHistoria } from './calendario';
import { SerieFondo, serieFondo, valorEnIndice } from './series';

export interface MezclaFicticia {
  id: string;
  clave: MezclaId;
  nombre: string;
  /** [id del catálogo, %]: suman 100 */
  pesos: readonly (readonly [string, number])[];
  /** Valor de unidad del último día hábil (el del Monitor del DesignLab) */
  valorHoy: number;
}

const BASE: readonly { id: string; clave: MezclaId; nombre: string; valorHoy: number }[] = [
  { id: '1', clave: 'CAUTA', nombre: 'Invested Cauta', valorHoy: 1124.38 },
  { id: '2', clave: 'DISCRETA', nombre: 'Invested Discreta', valorHoy: 1146.91 },
  { id: '3', clave: 'PACIENTE', nombre: 'Invested Paciente', valorHoy: 1171.55 },
  { id: '4', clave: 'DINÁMICA', nombre: 'Invested Dinámica', valorHoy: 1198.02 },
  { id: '5', clave: 'DECIDIDA', nombre: 'Invested Decidida', valorHoy: 1226.47 },
  { id: '6', clave: 'AUDAZ', nombre: 'Invested Audaz', valorHoy: 1259.8 },
];

/** Nombre público de Skandia → id del catálogo */
const CODIGO_POR_NOMBRE = new Map(FONDOS_FVP.flatMap((f) => (f[4] ? [[f[1], f[4]] as const] : [])));

export const MEZCLAS_INVESTED: readonly MezclaFicticia[] = BASE.map((m) => ({
  ...m,
  pesos: COMPOSICION_MEZCLAS[m.clave].map(([nombre, pct]) => [
    CODIGO_POR_NOMBRE.get(nombre) ?? nombre,
    pct,
  ]),
}));

/** Una mezcla por su id (1 a 6), su clave («PACIENTE») o su nombre («Invested Paciente») */
export function mezclaDe(ref: string): MezclaFicticia | undefined {
  const t = sinTildes(ref.trim().replace(/^mez:/i, ''));
  return MEZCLAS_INVESTED.find(
    (m) => m.id === t || sinTildes(m.clave) === t || sinTildes(m.nombre) === t,
  );
}

function sinTildes(x: string): string {
  return x.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
}

const memoria = new Map<string, SerieFondo | null>();

function generar(m: MezclaFicticia): SerieFondo | null {
  const series = m.pesos.map(([id, pct]) => ({ s: serieFondo(id), w: pct / 100 }));
  if (series.some((x) => !x.s)) return null;
  const n = calendarioHistoria().length;
  const inicio = Math.max(...series.map((x) => x.s?.inicio ?? n));
  if (inicio >= n - 1) return null;
  const logs = new Float64Array(n - inicio);
  for (let i = inicio + 1; i < n; i++) {
    let r = 0;
    for (const { s, w } of series) {
      const v0 = s ? valorEnIndice(s, i - 1) : null;
      const v1 = s ? valorEnIndice(s, i) : null;
      if (v0 && v1) r += w * (v1 / v0 - 1);
    }
    logs[i - inicio] = logs[i - inicio - 1] + Math.log(1 + r);
  }
  const fin = logs[logs.length - 1];
  return { inicio, valores: logs.map((l) => m.valorHoy * Math.exp(l - fin)) };
}

/** La serie de valor de unidad de una mezcla (null si no está) */
export function serieMezcla(ref: string): SerieFondo | null {
  const m = mezclaDe(ref);
  if (!m) return null;
  if (!memoria.has(m.id)) memoria.set(m.id, generar(m));
  return memoria.get(m.id) ?? null;
}
