// Lógica de «Cómo le fue» de la parte Portafolio (ComoLeFue de Wealth Navigator, 1 de diciembre de 2026): cada
// portafolio de los contratos marcados en el periodo que elija el asesor, con el selector de periodos de Monitor (3 y 6
// meses, año corrido, 12 y 24 meses o desde el inicio) y el título que lo dice. Al lado de cada portafolio, una
// minigráfica de su valor de unidad en el periodo; la gráfica completa, sus indicadores y su ficha están en su detalle,
// que se abre al tocar la fila. Las cifras son de Contigo: con varios contratos, la TIR de un portafolio compartido la
// consolida Contigo, como en Monitor. Sin la plantilla.
import { fmtP0, fmtP2 } from '../portafolios/analisis-ficha';
import { PERIODOS, type PeriodoFijo } from '../portafolios/calculos';
import { fmtFecha, fmtPctSigno, fmtPesosCorto, fmtValorUnidad } from '../portafolios/formato';
import type { PeriodoRango } from '../../interfaces/contigo';
import { rangoFechas, type Ventana } from '../portafolios/ventana';
import type { DesempenoPortafolios } from './datos';
import type { FilaDesempeno } from './desempeno';
import type { FondoAbierto } from './detalle-fondo';

/** Un periodo del selector o uno personalizado («rango:desde:hasta») */
export type PeriodoComoLeFue = PeriodoFijo | PeriodoRango;

const rangoDe = (p: PeriodoComoLeFue) => /^rango:(\d{4}-\d{2}-\d{2}):(\d{4}-\d{2}-\d{2})$/.exec(p);
export { PERIODOS };
export const PERIODO_INICIAL_COMO_LE_FUE: PeriodoComoLeFue = '12m';

/** «en los últimos 12 meses», «en el año corrido» o «desde el inicio»: va en el título y en las frases */
export const enElPeriodo = (p: PeriodoComoLeFue): string => {
  const r = rangoDe(p);
  if (r) return `del ${fmtFecha(r[1]!)} al ${fmtFecha(r[2]!)}`;
  return p === 'inicio'
    ? 'desde el inicio'
    : p === 'ytd'
      ? 'en el año corrido'
      : `en los ${(PERIODOS.find((x) => x.id === p)?.etiqueta ?? '').toLowerCase()}`;
};

export const NOMBRE_PERIODO_COMO_LE_FUE: Record<PeriodoFijo, string> = {
  '3m': '3 meses',
  '6m': '6 meses',
  ytd: 'Año corrido',
  '12m': '12 meses',
  '24m': '24 meses',
  inicio: 'Desde el inicio',
};

export const tituloComoLeFue = (p: PeriodoComoLeFue) => `Desempeño de los portafolios de tu cliente ${enElPeriodo(p)}`;
export const AYUDA_COMO_LE_FUE =
  'Saldo, aportes, retiros, ganancia y TIR de cada portafolio en sus contratos. Los aportes y retiros no son rentabilidad: la TIR los descuenta. Toca un portafolio para ver su gráfica, sus indicadores y en qué invierte.';
export const ENLACE_COMO_LE_FUE = 'Analizar en el Monitor';

/** El saldo de todos los portafolios */
export const totalComoLeFue = (filas: readonly FilaDesempeno[]) =>
  filas.reduce((t, f) => t + f.saldo, 0);

/** El chip del periodo; null hasta que llegan las fechas */
export function ventanaComoLeFue(
  periodo: PeriodoComoLeFue,
  d: Pick<DesempenoPortafolios, 'desde' | 'hasta'>,
): Ventana | null {
  return d.hasta
    ? {
        texto: rangoDe(periodo) ? 'Personalizado' : NOMBRE_PERIODO_COMO_LE_FUE[periodo as PeriodoFijo],
        fechas: rangoFechas(d.desde, d.hasta),
        otra: false,
        ayuda: `El periodo elegido en esta sección: ${rangoFechas(d.desde, d.hasta)}.`,
      }
    : null;
}

/** El detalle de un portafolio de la tabla: abre en el mismo periodo, con lo que tiene el cliente */
export const fondoDeFila = (
  f: FilaDesempeno,
  periodo: PeriodoComoLeFue,
  total: number,
): FondoAbierto => ({
  id: f.id,
  nombre: f.nombre,
  producto: f.producto,
  // El detalle tiene sus propios periodos: desde el inicio o un rango personalizado abren en 12 meses
  periodo: periodo === 'inicio' || rangoDe(periodo) ? undefined : (periodo as Exclude<PeriodoFijo, 'inicio'>),
  delCliente: {
    saldo: f.saldo,
    pct: total > 0 ? (f.saldo / total) * 100 : null,
    tirPct: f.tirPct,
    periodoTir: enElPeriodo(periodo),
  },
});

export const CONSULTANDO_COMO_LE_FUE = 'Consultando sus portafolios en Contigo…';
export const SIN_FILAS_COMO_LE_FUE =
  'Contigo no entregó portafolios con saldo en el contrato elegido en este periodo.';
export const DESLIZA_TABLA = 'Desliza la tabla para ver todas las cifras.';

/** Los encabezados de la tabla, con su explicación donde la tiene */
export const COLUMNAS_COMO_LE_FUE: readonly { etiqueta: string; ayuda?: string }[] = [
  { etiqueta: 'Portafolio' },
  {
    etiqueta: 'Valor de la unidad',
    ayuda: 'El valor de la unidad al final del periodo y cuánto cambió en el periodo',
  },
  { etiqueta: 'Saldo', ayuda: 'Saldo al final del periodo y su parte del total' },
  { etiqueta: 'Aportes' },
  { etiqueta: 'Retiros' },
  { etiqueta: 'Ganancia' },
  { etiqueta: 'TIR' },
];

/** Una fila de la tabla, lista para pintar; los `neg…` se resaltan en rojo */
export interface CeldasComoLeFue {
  verDetalle: string;
  etiquetaMinigrafica: string;
  /** Valor de la unidad en pesos al final del periodo */
  valorUnidad: string;
  variacion: string;
  negVariacion: boolean;
  saldo: string;
  parte: string;
  aportes: string;
  retiros: string;
  ganancia: string;
  negGanancia: boolean;
  /** «Calculando…» mientras la TIR consolidada no llega; «—» si Contigo no la entregó */
  tir: string;
  negTir: boolean;
}

export function celdasComoLeFue(
  f: FilaDesempeno,
  periodo: PeriodoComoLeFue,
  total: number,
): CeldasComoLeFue {
  return {
    verDetalle: `Ver el detalle de ${f.nombre}`,
    etiquetaMinigrafica: `Valor de la unidad ${enElPeriodo(periodo)}: ${fmtPctSigno(f.variacion)}`,
    valorUnidad: fmtValorUnidad(f.valorUnidad ?? null),
    variacion: fmtPctSigno(f.variacion),
    negVariacion: (f.variacion ?? 0) < 0,
    saldo: fmtPesosCorto(f.saldo),
    parte: total > 0 ? fmtP0((f.saldo / total) * 100) : '—',
    aportes: fmtPesosCorto(f.aportes),
    retiros: fmtPesosCorto(f.retiros),
    ganancia: fmtPesosCorto(f.ganancia),
    negGanancia: (f.ganancia ?? 0) < 0,
    tir: f.tirPendiente
      ? 'Calculando…'
      : f.tirPct === null
        ? '—'
        : `${f.tirPct > 0 ? '+' : ''}${fmtP2(f.tirPct)}`,
    negTir: (f.tirPct ?? 0) < 0,
  };
}

/** Los contratos que Contigo no entregó; null si no falta ninguno */
export const textoSinPuntosComoLeFue = (sinPuntos: readonly string[]) =>
  sinPuntos.length
    ? `No disponible: Contigo no entregó los portafolios ${sinPuntos.length === 1 ? `del contrato ${sinPuntos[0]}` : `de los contratos ${sinPuntos.join(', ')}`} en este periodo.`
    : null;

export const FUENTE_COMO_LE_FUE =
  'Contigo, los portafolios del contrato elegido. Valor de la unidad: su cambio en el periodo';
export const PREFIJO_FUENTE_COMO_LE_FUE = 'al';
