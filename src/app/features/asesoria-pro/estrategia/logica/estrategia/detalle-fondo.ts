// Lógica del detalle de un portafolio Skandia en la revisión de estrategia (DetalleFondo de Wealth Navigator, 1 de
// diciembre de 2026), con la anatomía del detalle de Monitor (vista Portafolios): título, pestañas «Desempeño» y «En qué
// invierte», el selector de periodos de Monitor, las cifras del periodo, la gráfica y la tabla de ventanas. Lo de Monitor
// que depende de lo que el cliente hizo (aportes, retiros, precio promedio, su TIR) no aplica a un portafolio que todavía
// no tiene: aquí todo es del portafolio, y si el cliente ya lo tiene en los contratos marcados se dice cuánto y cuál fue
// su TIR, con el enlace a Monitor para verlo completo. Valor de unidad de Contigo, indicadores de Monitor y la ficha
// guardada o el informe (la pestaña de Monitor, tal cual). Nada se rellena. Sin la plantilla.
import type {
  AlternativasEstrategia,
  FondoSkandia,
  MetricaActivo,
  MetricasEstrategia,
  PeriodoMetricas,
} from '../../interfaces/estrategia';
import type { Seccion } from '../../interfaces/seccion';
import { fmtP0, fmtP2 } from '../portafolios/analisis-ficha';
import { estadisticasVentanas, PERIODOS, rendimientosAnuales } from '../portafolios/calculos';
import { fmtFecha, fmtPctSigno, fmtPesosCorto } from '../portafolios/formato';
import { tipoPerfil } from '../portafolios/principales';
import type { FilaTabla } from '../portafolios/tabla-ventanas';
import { rangoFechas, ventanaUltimoDato, type Ventana } from '../portafolios/ventana';
import type { Punto } from './historico';

/** Lo que el cliente tiene hoy en el portafolio, en los contratos marcados */
export interface PosicionEnFondo {
  saldo: number;
  /** Parte de lo marcado (0–100) */
  pct: number | null;
  /** TIR del cliente en el portafolio, en % EA; null si no hay una sola cifra de Contigo */
  tirPct?: number | null;
  /** De qué periodo es esa TIR, dentro de una frase: «en los últimos 12 meses», «desde el inicio» */
  periodoTir?: string;
}

export interface FondoAbierto {
  id: string;
  nombre: string;
  producto?: string | null;
  /** null: el cliente no lo tiene en los contratos marcados */
  delCliente: PosicionEnFondo | null;
  /** El periodo con que abre (el de la sección desde donde se abrió); 12 meses si no se dice */
  periodo?: PeriodoMetricas | undefined;
}

/** Los periodos de Monitor que tienen indicadores de Contigo para un portafolio (sin «desde el inicio») */
export type PeriodoFondo = Extract<PeriodoMetricas, '3m' | '6m' | '12m' | '24m'>;
export const PERIODOS_FONDO = PERIODOS.filter(
  (p): p is (typeof PERIODOS)[number] & { id: PeriodoFondo } =>
    ['3m', '6m', '12m', '24m'].includes(p.id),
);
export const MESES_PERIODO_FONDO: Record<PeriodoFondo, number> = {
  '3m': 3,
  '6m': 6,
  '12m': 12,
  '24m': 24,
};
export const NOMBRE_PERIODO_FONDO: Record<PeriodoFondo, string> = {
  '3m': '3 meses',
  '6m': '6 meses',
  '12m': '12 meses',
  '24m': '24 meses',
};

/** El periodo con que abre el detalle: el de la sección desde donde se abrió si lo tiene; si no, 12 meses */
export const periodoInicial = (f: Pick<FondoAbierto, 'periodo'>): PeriodoFondo =>
  f.periodo && f.periodo in MESES_PERIODO_FONDO ? (f.periodo as PeriodoFondo) : '12m';

/** yyyy-mm-dd menos unos meses */
export function restarMeses(fecha: string, meses: number): string {
  const [a, m, d] = fecha.slice(0, 10).split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(a, m - 1 - meses, d)).toISOString().slice(0, 10);
}

/** Las marcas del eje de la gráfica: «nov. 26» */
export const fmtMesEje = (f: string) =>
  new Date(`${f}T12:00:00`).toLocaleDateString('es-CO', { month: 'short', year: '2-digit' });
/** El eje vertical: el valor de la unidad sin decimales */
export const fmtEjeUnidad = (v: number) => v.toLocaleString('es-CO', { maximumFractionDigits: 0 });
/** El valor de la unidad: «$ 1.234,56» */
export const fmtUnidad = (v: number) =>
  `$ ${v.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const fmtRatio = (v: number) =>
  v.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export type PestanaDetalle = 'desempeno' | 'composicion';
export const PESTANAS_DETALLE: readonly { id: PestanaDetalle; etiqueta: string }[] = [
  { id: 'desempeno', etiqueta: 'Desempeño' },
  { id: 'composicion', etiqueta: 'En qué invierte' },
];
export const ARIA_PESTANAS_DETALLE = 'Qué ver del portafolio';

/** El portafolio en el catálogo de Skandia */
export const fondoDelCatalogo = (
  catalogo: AlternativasEstrategia | null | undefined,
  id: string,
): FondoSkandia | undefined =>
  catalogo?.fondos.estado === 'ok'
    ? catalogo.fondos.datos.find((x) => x.id.toUpperCase() === id.toUpperCase())
    : undefined;

/** «Renta fija · perfil moderado · FPV»; «Portafolio Skandia» sin nada */
export function subtituloDetalle(
  fondo: FondoSkandia | undefined,
  producto: string | null | undefined,
): string {
  const partes = [
    fondo?.clasificacion,
    // «NA» u otro perfil que no se reconoce es sin perfil (principales.ts): no se escribe
    fondo?.perfil && tipoPerfil(fondo.perfil) ? `perfil ${fondo.perfil.toLowerCase()}` : null,
    producto ?? null,
  ].filter(Boolean);
  return partes.length ? partes.join(' · ') : 'Portafolio Skandia';
}

export const etiquetaLoTiene = (delCliente: PosicionEnFondo | null) =>
  delCliente ? 'Lo tiene hoy' : 'No lo tiene hoy';

/** Las fechas de la consulta: una sola de 24 meses (la gráfica toma el periodo y la tabla de ventanas, su último año) */
export const fechasDetalle = (hoy: string) => ({ desde: restarMeses(hoy, 24), hasta: hoy });

/** Los activos que se piden a Monitor para los indicadores */
export const activosDetalle = (id: string) => [
  { tipoActivo: 'portafolio_skandia' as const, idReferencia: id },
];

/** Lo que tiene el cliente en el portafolio, por partes («(12 % del contrato)», « · su TIR en … », «+8,12 %») */
export function lineaDelCliente(p: PosicionEnFondo): {
  saldo: string;
  parte: string | null;
  prefijoTir: string | null;
  tir: string | null;
} {
  return {
    saldo: fmtPesosCorto(p.saldo),
    parte: p.pct !== null ? ` (${fmtP0(p.pct)} del contrato)` : null,
    prefijoTir: p.tirPct != null ? ` · su TIR ${p.periodoTir ? `${p.periodoTir} ` : ''}` : null,
    tir: p.tirPct != null ? `${p.tirPct > 0 ? '+' : ''}${fmtP2(p.tirPct)}` : null,
  };
}
export const PREFIJO_DEL_CLIENTE = 'En el contrato elegido tiene ';
export const ENLACE_MONITOR_DETALLE = 'Sus aportes y su precio promedio en el Monitor';

/** Una cifra del periodo; `mal`: negativa (se resalta) */
export interface KpiDetalle {
  e: string;
  v: string;
  mal?: boolean;
}

export interface DesempenoDetalle {
  /** Toda la serie consultada (24 meses) */
  toda: Punto[];
  /** La serie del periodo elegido */
  serie: Punto[];
  variacion: number | null;
  /** La unidad bajó en el periodo: la línea va en rojo */
  baja: boolean;
  metrica: MetricaActivo | null;
  corte: string | null;
  /** El chip del periodo elegido */
  ventana: Ventana;
  /** El chip de los indicadores de Monitor */
  ventanaMonitor: Ventana;
  kpis: KpiDetalle[];
  /** Por qué no hay indicadores; null si los hay o aún se consultan */
  avisoIndicadores: string | null;
}

/**
 * Las cifras del desempeño de un portafolio. `series`: la consulta de valor de unidad (undefined mientras se consulta);
 * `metricas`: la de indicadores de Monitor (undefined mientras se consulta). `hoy`: yyyy-mm-dd
 */
export function desempenoDetalle(e: {
  id: string;
  periodo: PeriodoFondo;
  hoy: string;
  series: Seccion<Readonly<Record<string, readonly Punto[]>>> | undefined;
  metricas: Seccion<MetricasEstrategia> | undefined;
}): DesempenoDetalle {
  const id = e.id.toUpperCase();
  const toda = e.series?.estado === 'ok' ? [...(e.series.datos[id] ?? [])] : [];
  const desde = restarMeses(e.hoy, MESES_PERIODO_FONDO[e.periodo]);
  const serie = toda.filter((p) => p.fecha >= desde);
  const ini = serie[0];
  const fin = serie.at(-1);
  const variacion = ini && fin && serie.length > 1 ? fin.valor / ini.valor - 1 : null;
  const mq = e.metricas;
  const metrica =
    mq?.estado === 'ok'
      ? (mq.datos.activos.find((a) => a.idReferencia.toUpperCase() === id) ?? null)
      : null;
  const corte = mq?.estado === 'ok' ? mq.datos.fechaCorte : null;
  const nombre = NOMBRE_PERIODO_FONDO[e.periodo];
  const ventana: Ventana = {
    texto: nombre,
    fechas: ini && fin ? rangoFechas(ini.fecha, fin.fecha) : null,
    otra: false,
    ayuda: `El periodo elegido arriba${ini && fin ? `: ${rangoFechas(ini.fecha, fin.fecha)}` : ''}.`,
  };
  const ventanaMonitor: Ventana = {
    texto: `Contigo · ${nombre}`,
    fechas: corte ? `corte ${fmtFecha(corte)}` : null,
    otra: true,
    ayuda: `Indicadores de Monitor para el portafolio en ${nombre}${corte ? `, con corte al ${fmtFecha(corte)}` : ''}. Contigo cuenta su periodo hasta su fecha de corte.`,
  };
  const sinMetrica = mq === undefined ? '…' : '—';
  const m = metrica;
  const kpis: KpiDetalle[] = [
    {
      e: 'Variación de la unidad',
      v: e.series === undefined ? '…' : fmtPctSigno(variacion),
      mal: (variacion ?? 0) < 0,
    },
    { e: 'TEA', v: m?.tea != null ? fmtP2(m.tea) : sinMetrica, mal: (m?.tea ?? 0) < 0 },
    { e: 'Volatilidad', v: m?.volatilidad != null ? fmtP2(m.volatilidad) : sinMetrica },
    {
      e: 'Rentabilidad por riesgo',
      v: m?.ratioRetornoRiesgo != null ? fmtRatio(m.ratioRetornoRiesgo) : sinMetrica,
    },
  ];
  return {
    toda,
    serie,
    variacion,
    baja: (variacion ?? 0) < 0,
    metrica,
    corte,
    ventana,
    ventanaMonitor,
    kpis,
    avisoIndicadores:
      mq?.estado === 'ok' && !metrica
        ? 'Monitor no tiene indicadores de este portafolio en el periodo.'
        : mq && mq.estado !== 'ok'
          ? 'No disponible: Contigo no entregó los indicadores de Monitor.'
          : null,
  };
}

export const ETIQUETA_INDICADORES = 'Indicadores';
export const CONSULTANDO_VALOR_UNIDAD = 'Consultando el valor de unidad en Contigo…';

/** Por qué no se dibuja la gráfica (menos de dos puntos en el periodo) */
export const textoSinSerie = (series: Seccion<unknown> | undefined) =>
  series?.estado === 'error'
    ? `No disponible: ${series.mensaje} (${series.servicio ?? 'Contigo'}).`
    : 'No disponible: Contigo no entregó el valor de unidad de este portafolio en el periodo.';

/** El color de la línea: rojo si la unidad bajó en el periodo */
export const colorLineaDetalle = (baja: boolean) =>
  baja ? 'var(--destructive)' : 'var(--primary)';

export const ETIQUETA_VALOR_UNIDAD = 'Valor de la unidad';
export const nombreGraficaDetalle = (nombre: string) => `valor-de-unidad-${nombre}`;
export const tituloGraficaDetalle = (nombre: string) => `Valor de la unidad de ${nombre}`;

/** La tabla de ventanas del portafolio: su último año hasta el último dato (solo con más de un punto) */
export function tablaDetalle(
  f: Pick<FondoAbierto, 'id' | 'nombre'>,
  toda: readonly Punto[],
): { titulo: string; que: string; ventana: Ventana; filas: FilaTabla[] } | null {
  if (toda.length <= 1) return null;
  return {
    titulo: 'Portafolio',
    que: 'el valor de la unidad',
    ventana: ventanaUltimoDato(toda.at(-1)?.fecha ?? null),
    filas: [
      {
        id: f.id,
        nombre: f.nombre,
        color: 'var(--primary)',
        stats: estadisticasVentanas(toda),
        anios: rendimientosAnuales(toda),
      },
    ],
  };
}

export const NOTA_DETALLE =
  'Variación: cambio del valor de la unidad en el periodo (calculada con el valor de unidad de Contigo). TEA, volatilidad y rentabilidad por riesgo: los indicadores de Monitor para el portafolio. Son del portafolio, no del dinero del cliente: no dependen de sus aportes ni retiros. La rentabilidad pasada no garantiza rentabilidades futuras.';
export const FUENTE_DETALLE = 'Contigo, valor de unidad del portafolio e indicadores de Monitor';
export const PREFIJO_FUENTE_DETALLE = 'hasta el';
