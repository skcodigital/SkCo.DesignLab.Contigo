// El reporte en PDF del paso 2 («Revisión de tu portafolio»), como el reporte de revisión de Wealth Navigator: portada,
// resumen con saldo, ganancia, TIR e inflación, en qué está invertido, sus portafolios, la TIR por periodo y los aportes
// y retiros. Con las mismas cifras del paso 2 y de tú, como el correo. Lógica pura, sin I/O.
import type { FilaDesempeno } from './desempeno';
import type { Reparto } from './reparto';
import { segmentosFamilia } from './diversificacion';
import { sinCodigo } from './grafica-desempeno';
import { categoriasDe } from '../portafolios/composicion-cliente';

export const TITULO_REPORTE = 'Revisión de tu portafolio';
export const NOTA_PIE_REPORTE =
  'Cifras de Contigo. La rentabilidad pasada no garantiza rentabilidades futuras. Contenido informativo, no es asesoría ni recomendación de Skandia (Decreto 1239 de 2024 y Circular Externa 014 de 2025).';

/** Las columnas de «TIR por periodo» (los periodos del paso 2) */
export const PERIODOS_TIR_REPORTE = [
  { id: '3m', etiqueta: '3 m' },
  { id: '6m', etiqueta: '6 m' },
  { id: 'ytd', etiqueta: 'YTD' },
  { id: '12m', etiqueta: '12 m' },
  { id: '24m', etiqueta: '24 m' },
] as const;
export type PeriodoTirReporte = (typeof PERIODOS_TIR_REPORTE)[number]['id'];

export interface EntradaReporte {
  /** Los portafolios del periodo del reporte (12 meses) */
  filas: readonly FilaDesempeno[];
  desde: string | null;
  hasta: string | null;
  /** La composición por clase de activo de los contratos */
  clase: Reparto;
  /** Las filas de cada periodo de la tabla de TIR */
  porPeriodo: Partial<Record<PeriodoTirReporte, readonly FilaDesempeno[]>>;
  /** La inflación acumulada del periodo (fracción); null sin la serie del IPC */
  inflacion: number | null;
}

export interface FilaPortafolioReporte {
  nombre: string;
  unidades: number | null;
  valorUnidad: number | null;
  saldo: number;
  peso: number;
  /** Fracción */
  variacion: number | null;
  /** Fracción EA */
  tir: number | null;
  ganancia: number | null;
}

export interface MovimientoReporte {
  fecha: string;
  tipo: 'Aporte' | 'Retiro';
  contrato: string;
  portafolio: string;
  /** Con signo: los retiros en negativo */
  monto: number;
}

export interface Reporte {
  saldo: number;
  ganancia: number | null;
  /** TIR del total, ponderada por saldo (fracción EA) */
  tir: number | null;
  /** Inflación del periodo: acumulada y en EA (fracción) */
  inflacion: { acumulada: number; ea: number } | null;
  /** Lo que la TIR le ganó a la inflación cada año (fracción) */
  sobreIpc: number | null;
  nPortafolios: number;
  nPerdida: number;
  destacados: string[];
  /** «45,8 % renta fija · 41,8 % renta variable…» */
  familias: { etiqueta: string; pct: number }[];
  clases: { nombre: string; color: string; pct: number; monto: number }[];
  portafolios: FilaPortafolioReporte[];
  tirPorPeriodo: { nombre: string; tir: Partial<Record<PeriodoTirReporte, number | null>> }[];
  movimientos: MovimientoReporte[];
}

const pct1 = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });

/** Los días entre dos fechas yyyy-mm-dd */
const dias = (desde: string, hasta: string) =>
  Math.max(1, (Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000);

/** La TIR del total: promedio de la de cada portafolio, ponderado por su saldo (fracción EA) */
export function tirPonderada(filas: readonly Pick<FilaDesempeno, 'saldo' | 'tirPct'>[]): number | null {
  const con = filas.filter((f) => f.tirPct !== null && f.saldo > 0);
  const base = con.reduce((t, f) => t + f.saldo, 0);
  return base > 0 ? con.reduce((t, f) => t + (f.tirPct! / 100) * f.saldo, 0) / base : null;
}

export function reportePortafolio(e: EntradaReporte): Reporte {
  const filas = [...e.filas].sort((a, b) => b.saldo - a.saldo);
  const saldo = filas.reduce((t, f) => t + f.saldo, 0);
  const ganancias = filas.map((f) => f.ganancia).filter((g): g is number => g !== null);
  const ganancia = ganancias.length ? ganancias.reduce((a, b) => a + b, 0) : null;
  const tir = tirPonderada(filas);
  const inflacion =
    e.inflacion !== null && e.desde && e.hasta
      ? { acumulada: e.inflacion, ea: Math.pow(1 + e.inflacion, 365 / dias(e.desde, e.hasta)) - 1 }
      : null;
  const sobreIpc = tir !== null && inflacion ? (1 + tir) / (1 + inflacion.ea) - 1 : null;

  // Lo más importante
  const conSaldo = filas.filter((f) => f.saldo > 0);
  const destacados: string[] = [];
  if (inflacion) {
    const ganan = conSaldo.filter((f) => f.variacion !== null && f.variacion > inflacion.acumulada).length;
    destacados.push(
      `${ganan} de ${conSaldo.length} portafolios le ganaron a la inflación del periodo (${pct1.format(inflacion.acumulada * 100)} % acumulada).`,
    );
  }
  const crecio = [...conSaldo].filter((f) => f.variacion !== null).sort((a, b) => b.variacion! - a.variacion!)[0];
  if (crecio)
    destacados.push(`El portafolio que más creció fue ${sinCodigo(crecio.nombre)}, con ${pct1.format(crecio.variacion! * 100)} %.`);
  const mayor = conSaldo[0];
  if (mayor && saldo > 0)
    destacados.push(`${sinCodigo(mayor.nombre)} concentra el ${Math.round((mayor.saldo / saldo) * 100)} % de tu saldo.`);

  // En qué está invertido: por clase de activo, con su parte del saldo en pesos
  const cats = new Map(categoriasDe('clase').map((c) => [c.id, c]));
  const clases = Object.entries(e.clase.partes)
    .filter(([, v]) => v >= 0.05)
    .sort((a, b) => b[1] - a[1])
    .map(([id, v]) => ({
      nombre: cats.get(id)?.nombre ?? id,
      color: cats.get(id)?.color ?? 'var(--muted)',
      pct: v,
      monto: (v / 100) * saldo,
    }));
  if (e.clase.sinDato >= 0.5)
    clases.push({ nombre: 'Sin ficha o sin el dato', color: 'var(--muted)', pct: e.clase.sinDato, monto: (e.clase.sinDato / 100) * saldo });
  const familias = segmentosFamilia(e.clase)
    .filter((s) => s.etiqueta !== 'Sin dato')
    .sort((a, b) => b.pct - a.pct)
    .map((s) => ({ etiqueta: s.etiqueta.toLowerCase(), pct: s.pct }));

  const portafolios = filas.map((f) => ({
    nombre: sinCodigo(f.nombre),
    unidades: f.valorUnidad ? f.saldo / f.valorUnidad : null,
    valorUnidad: f.valorUnidad ?? null,
    saldo: f.saldo,
    peso: saldo > 0 ? f.saldo / saldo : 0,
    variacion: f.variacion,
    tir: f.tirPct === null ? null : f.tirPct / 100,
    ganancia: f.ganancia,
  }));

  const tirPorPeriodo = conSaldo.map((f) => ({
    nombre: sinCodigo(f.nombre),
    tir: Object.fromEntries(
      PERIODOS_TIR_REPORTE.map((p) => {
        const x = e.porPeriodo[p.id]?.find((y) => y.id === f.id);
        return [p.id, x?.tirPct == null ? null : x.tirPct / 100];
      }),
    ) as Partial<Record<PeriodoTirReporte, number | null>>,
  }));

  // Aportes y retiros: uno por día, tipo y contrato, con la suma de sus portafolios
  const grupos = new Map<string, MovimientoReporte & { nombres: Set<string> }>();
  for (const f of filas)
    for (const m of f.movimientos ?? []) {
      const k = `${m.fecha}|${m.tipo}|${m.contrato}`;
      const g = grupos.get(k) ?? {
        fecha: m.fecha,
        tipo: m.tipo === 'aporte' ? ('Aporte' as const) : ('Retiro' as const),
        contrato: m.contrato,
        portafolio: '',
        monto: 0,
        nombres: new Set<string>(),
      };
      g.monto += m.tipo === 'aporte' ? m.monto : -m.monto;
      g.nombres.add(sinCodigo(f.nombre));
      grupos.set(k, g);
    }
  const movimientos = [...grupos.values()]
    .map(({ nombres, ...g }) => ({
      ...g,
      portafolio: nombres.size === 1 ? [...nombres][0]! : `${nombres.size} portafolios`,
    }))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || a.tipo.localeCompare(b.tipo));

  return {
    saldo,
    ganancia,
    tir,
    inflacion,
    sobreIpc,
    nPortafolios: conSaldo.length,
    nPerdida: conSaldo.filter((f) => (f.ganancia ?? 0) < 0).length,
    destacados,
    familias,
    clases,
    portafolios,
    tirPorPeriodo,
    movimientos,
  };
}

// --- Cómo creció: los portafolios con más saldo en base 100, con la inflación ---

export interface LineaReporte {
  nombre: string;
  color: string;
  d: string;
  punteada?: boolean;
}

/**
 * Las líneas en base 100 de un lienzo `ancho`×`alto`, con la escala común: los `max` portafolios con más saldo y la
 * inflación (si hay serie), y las marcas del eje (mínimo, máximo y 100)
 */
export function lineasReporte(
  filas: readonly Pick<FilaDesempeno, 'nombre' | 'saldo' | 'serie'>[],
  ipc: readonly { fecha: string; valor: number }[],
  ancho = 640,
  alto = 220,
  max = 5,
): { lineas: LineaReporte[]; eje: { valor: number; y: number }[]; desde: string | null; hasta: string | null } {
  const base100 = (s: readonly { fecha: string; valor: number }[]) =>
    s.length > 1 && s[0]!.valor > 0 ? s.map((p) => ({ fecha: p.fecha, v: (p.valor / s[0]!.valor) * 100 })) : [];
  const series = [...filas]
    .filter((f) => f.saldo > 0)
    .sort((a, b) => b.saldo - a.saldo)
    .slice(0, max)
    .map((f, i) => ({ nombre: sinCodigo(f.nombre), color: `var(--sk-charts-c0${i + 1})`, puntos: base100(f.serie), punteada: false }))
    .filter((s) => s.puntos.length);
  const inf = base100(ipc);
  if (inf.length) series.push({ nombre: 'Inflación (IPC)', color: '#b3a7d6', puntos: inf, punteada: true });
  const todas = series.flatMap((s) => s.puntos);
  if (!todas.length) return { lineas: [], eje: [], desde: null, hasta: null };
  const t = (f: string) => Date.parse(`${f}T00:00:00Z`);
  const t0 = Math.min(...todas.map((p) => t(p.fecha)));
  const t1 = Math.max(...todas.map((p) => t(p.fecha)));
  const vmin = Math.min(100, ...todas.map((p) => p.v));
  const vmax = Math.max(100, ...todas.map((p) => p.v));
  const pad = (vmax - vmin) * 0.05 || 1;
  const y = (v: number) => alto - ((v - (vmin - pad)) / (vmax - vmin + 2 * pad)) * alto;
  const x = (f: string) => (t1 > t0 ? ((t(f) - t0) / (t1 - t0)) * ancho : 0);
  return {
    lineas: series.map((s) => ({
      nombre: s.nombre,
      color: s.color,
      punteada: s.punteada || undefined,
      d: s.puntos.map((p, k) => `${k ? 'L' : 'M'}${x(p.fecha).toFixed(1)},${y(p.v).toFixed(1)}`).join(' '),
    })),
    eje: [...new Set([Math.round(vmax), 100, Math.round(vmin)])].map((v) => ({ valor: v, y: y(v) })),
    desde: new Date(t0).toISOString().slice(0, 10),
    hasta: new Date(t1).toISOString().slice(0, 10),
  };
}

/** Una tasa anual en % por día (la inflación) llevada a un índice que arranca en 100, capitalizando día a día */
export function indiceDeTasa(puntos: readonly { fecha: string; valor: number }[]): { fecha: string; valor: number }[] {
  if (!puntos.length) return [];
  let v = 100;
  return puntos.map((p, i) => {
    if (i) {
      const ant = puntos[i - 1]!;
      v *= Math.pow(1 + ant.valor / 100, dias(ant.fecha, p.fecha) / 365);
    }
    return { fecha: p.fecha, valor: v };
  });
}
