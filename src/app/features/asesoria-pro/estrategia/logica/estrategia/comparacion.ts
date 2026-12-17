// Lógica de la comparación de lo que el cliente tiene hoy con una distribución, en Alternativas (Comparacion de Wealth
// Navigator, validación con asesores de diciembre de 2026, lote 3): el aviso de que es una simulación, la composición
// por clase de activo como en Monitor, qué saldría y qué entraría de cada portafolio, la volatilidad con la alerta por
// perfil y las métricas con datos pasados. Los cálculos están en historico, movimientos y perfil-volatilidad; aquí solo
// los textos y las filas. Sin la plantilla.
import {
  categoriasDe,
  SIN_FICHA,
  type ComposicionCliente,
} from '../portafolios/composicion-cliente';
import { fmtFecha, fmtPct, fmtPctSigno, fmtPesosCorto } from '../portafolios/formato';
import { BANDAS_PERFIL, perfilDeVolatilidad, type PerfilRiesgo } from '../portafolios/volatilidad';
import { VENTANAS_HISTORICO, type MetricasHistorico, type VentanaHistorico } from './historico';
import type { Movimiento, Movimientos } from './movimientos';
import type { LecturaPerfil } from './perfil-volatilidad';

/** «conservador», «moderado», «agresivo» */
export const nombrePerfilBanda = (p: PerfilRiesgo) =>
  BANDAS_PERFIL.find((b) => b.perfil === p)?.etiqueta.toLowerCase() ?? p;

export const FUENTE_PERFIL = {
  recomendacion: 'de su última Recomendación Profesional',
  contratos: 'registrado en el contrato elegido',
} as const;

/** «en los últimos 3 años», «en el último año» */
export const textoVentana = (v: VentanaHistorico) =>
  `en ${v === '1a' ? 'el último año' : `los últimos ${VENTANAS_HISTORICO.find((x) => x.id === v)?.etiqueta ?? v}`}`;

// --- El aviso de simulación (arriba, en rojo como se acordó con el asesor) ---

export const AVISO_SIMULACION = {
  titulo: 'Simulación para la conversación, no una recomendación',
  texto:
    'Compara lo que el cliente tiene hoy con una distribución hipotética, con las fichas guardadas y los valores de unidad pasados de cada portafolio. La rentabilidad pasada no garantiza rentabilidades futuras. La decisión es del cliente: Autogestión es un servicio de sólo ejecución y la Estrategia Invested se asigna con una Recomendación Profesional en Contigo.',
} as const;

// --- La alerta por perfil ---

/**
 * La alerta por perfil arriba de todo, para que se vea al plantear la estrategia (solo si no corresponde); null si no
 * hay alerta. El título va en negrilla y el texto debajo. Una estrategia por fuera del perfil nunca se bloquea: se
 * advierte y se dice quién decide y qué pasa al cierre (decisión de producto del 16 de diciembre de 2026)
 */
export const ALERTA_PERFIL_TITULO = 'Esta estrategia está por fuera de su perfil de riesgo';
export const ALERTA_PERFIL_DECISION =
  'El cliente puede elegirla: la decisión es suya y asume ese riesgo. Si sigue con ella, al cierre se hace una Recomendación Profesional en la que deja constancia de que se aparta de la recomendación de Skandia para su perfil.';

export function alertaPerfil(
  lectura: LecturaPerfil,
  volatilidad: number | null,
  ventana: VentanaHistorico,
): { titulo: string; texto: string } | null {
  if (lectura.estado !== 'no-coincide' || volatilidad === null) return null;
  return {
    titulo: ALERTA_PERFIL_TITULO,
    texto: `Con los datos ${textoVentana(ventana)} se movió como un perfil ${nombrePerfilBanda(lectura.banda.perfil)} (volatilidad anual de ${fmtPct(volatilidad)}): tiene ${lectura.direccion === 'mas' ? 'más' : 'menos'} riesgo del que corresponde a su perfil ${nombrePerfilBanda(lectura.perfil)} ${FUENTE_PERFIL[lectura.fuente]}. ${ALERTA_PERFIL_DECISION}`,
  };
}

// --- La composición comparada ---

export const SIN_SALDO_COLUMNA = 'Sin saldo para mostrar.';

/** Las posiciones netas negativas que no caben en la torta; null si no hay */
export const textoNegativas = (c: Pick<ComposicionCliente, 'negativas'>) =>
  c.negativas.length
    ? `Además, posiciones netas negativas (no caben en la torta): ${c.negativas.map((p) => `${p.nombre} ${fmtPct(p.pct)}`).join(', ')}.`
    : null;

export const CONSULTANDO_FICHAS_COMPARACION =
  'Consultando las fichas técnicas guardadas: mientras llegan, su parte se ve como «sin ficha».';
export const CAPTION_COMPOSICION = 'Composición por clase de activo, hoy y con la distribución';
export const COLUMNA_CLASE = 'Clase de activo';
export const COLUMNA_CAMBIO = 'Cambio';

/** Una fila de la tabla de clases: fracciones de hoy y con la distribución */
export interface FilaClaseComparada {
  id: string;
  nombre: string;
  color: string;
  rayas?: readonly [string, string] | undefined;
  hoy: number;
  despues: number;
}

/** Las clases de activo con peso hoy o con la distribución (más «sin ficha o sin el dato») */
export function filasClaseComparada(
  hoy: Pick<ComposicionCliente, 'partes'>,
  propuesta: Pick<ComposicionCliente, 'partes'>,
): FilaClaseComparada[] {
  const pct = (c: Pick<ComposicionCliente, 'partes'>) =>
    new Map(c.partes.map((p) => [p.id, p.pct]));
  const a = pct(hoy);
  const b = pct(propuesta);
  return [
    ...categoriasDe('clase'),
    { id: SIN_FICHA, nombre: 'Sin ficha o sin el dato', color: 'var(--muted)' },
  ]
    .map((cat) => ({ ...cat, hoy: a.get(cat.id) ?? 0, despues: b.get(cat.id) ?? 0 }))
    .filter((f) => f.hoy >= 0.005 || f.despues >= 0.005);
}

/** El cambio de una clase en puntos: «+12 pts», «−3 pts»; «—» con menos de medio punto. `fuerte`: 5 puntos o más */
export function cambioClase(f: Pick<FilaClaseComparada, 'hoy' | 'despues'>): {
  texto: string;
  fuerte: boolean;
} {
  const cambio = (f.despues - f.hoy) * 100;
  return {
    texto:
      Math.abs(cambio) < 0.5
        ? '—'
        : `${cambio > 0 ? '+' : '−'}${Math.abs(cambio).toLocaleString('es-CO', { maximumFractionDigits: 0 })} pts`,
    fuerte: Math.abs(cambio) >= 5,
  };
}

// --- Qué saldría y qué entraría ---

/** El resumen de lo que se movería (nunca en rojo o verde: mover no es ganar ni perder) */
export function resumenMovimientos(m: Movimientos): string {
  const salen = m.filas.filter((f) => f.cambio < 0).length;
  const entran = m.filas.filter((f) => f.cambio > 0).length;
  return salen + entran === 0
    ? 'Con esta distribución no se movería plata: los porcentajes son los de hoy.'
    : `Saldrían ${fmtPesosCorto(m.sale)} de ${salen} ${salen === 1 ? 'portafolio' : 'portafolios'} y entrarían ${fmtPesosCorto(m.entra)} a ${entran} ${entran === 1 ? 'portafolio' : 'portafolios'}.`;
}

export const ARIA_MOVIMIENTOS = 'Qué saldría y qué entraría de cada portafolio';
/** Aviso de la fila de un portafolio cerrado del que saldría plata (con ícono, nunca solo color) */
export const AVISO_SALE_DE_CERRADO = 'Está cerrado: hoy no se pueden vender sus unidades';

/** «25 % → 40 % · hoy $12,3 M» */
export const detalleMovimiento = (f: Movimiento) =>
  `${fmtPct(f.pctHoy / 100)} → ${fmtPct(f.pctDespues / 100)} · hoy ${fmtPesosCorto(f.hoy)}`;

/** «Saldrían $3 M» (flecha abajo), «Entrarían $3 M» (flecha arriba) o «Sin cambio» */
export const cambioMovimiento = (f: Pick<Movimiento, 'cambio'>) =>
  f.cambio < 0
    ? { direccion: 'sale' as const, texto: `Saldrían ${fmtPesosCorto(-f.cambio)}` }
    : f.cambio > 0
      ? { direccion: 'entra' as const, texto: `Entrarían ${fmtPesosCorto(f.cambio)}` }
      : { direccion: null, texto: 'Sin cambio' };

export const notaMovimientos = (saldoAl: string | null) =>
  `Montos aproximados con el saldo${saldoAl ? ` al ${fmtFecha(saldoAl)}` : ''} del contrato elegido. No incluyen costos de traslado, retenciones ni impuestos; lo que se mueva depende del valor de unidad del día en que se procese. Un porcentaje que queda como hoy, o que cambia menos de medio punto, se toma como sin cambio.`;

// --- Volatilidad y perfil ---

export interface LineaComparada {
  id: string;
  nombre: string;
  color: string;
  punteada?: boolean;
}

/**
 * La lectura de la distribución frente al perfil del cliente, con ícono y texto (nunca solo color); null sin
 * volatilidad. `icono`: «ok» (corresponde), «alerta» (no corresponde y se alerta) o null; `resaltar`: el texto va en el
 * color principal
 */
export function lecturaDistribucion(
  lectura: LecturaPerfil,
  alertar: boolean,
): { texto: string; icono: 'ok' | 'alerta' | null; resaltar: boolean } | null {
  if (lectura.estado === 'sin-volatilidad') return null;
  const banda = nombrePerfilBanda(lectura.banda.perfil);
  if (lectura.estado === 'coincide')
    return {
      icono: 'ok',
      resaltar: false,
      texto: `Se mueve como un perfil ${banda}: corresponde al perfil del cliente ${FUENTE_PERFIL[lectura.fuente]}.`,
    };
  if (lectura.estado === 'no-coincide')
    return {
      icono: alertar ? 'alerta' : null,
      resaltar: alertar,
      texto: `Se mueve como un perfil ${banda}, ${lectura.direccion === 'mas' ? 'más' : 'menos'} que el perfil ${nombrePerfilBanda(lectura.perfil)} del cliente ${FUENTE_PERFIL[lectura.fuente]}.`,
    };
  if (lectura.estado === 'varios-perfiles')
    return {
      icono: null,
      resaltar: false,
      texto: `Se mueve como un perfil ${banda}. Los contratos elegidos tienen perfiles distintos (${lectura.perfiles.map(nombrePerfilBanda).join(' y ')}): ${lectura.coincide ? 'corresponde a uno de ellos' : 'no corresponde a ninguno'}.`,
    };
  return {
    icono: null,
    resaltar: false,
    texto: `Se mueve como un perfil ${banda}. Contigo no trae un perfil del cliente para comparar.`,
  };
}

/** La lectura de una línea que no es la distribución: solo su banda */
export const lecturaLinea = (volatilidad: number) =>
  `Se mueve como un perfil ${nombrePerfilBanda(perfilDeVolatilidad(volatilidad).perfil)}.`;

/** La escala del termómetro: hasta 15 % o un poco más que la mayor, como en Monitor */
export function escalaVolatilidad(
  lineas: readonly LineaComparada[],
  metricas: Readonly<Record<string, MetricasHistorico | null>>,
): number {
  const valores = lineas
    .map((l) => metricas[l.id]?.volatilidad ?? null)
    .filter((v): v is number => v !== null);
  return Math.max(0.15, ...valores.map((v) => v * 1.15));
}

export const SIN_VOLATILIDAD =
  'Sin datos suficientes en el periodo para calcularla (hacen falta al menos 10 días con dato).';

export const notaVolatilidadPerfil = (alertar: boolean) =>
  `Volatilidad anual de la simulación en el periodo, con la fórmula del Monitor. Bandas provisionales: conservador hasta 3 %, moderado de 3 % a 8,5 % y agresivo por encima de 8,5 %, mientras Riesgos entrega las oficiales.${
    alertar
      ? ''
      : ' Las mezclas Invested las arma Skandia para cada perfil: aquí no se alerta, y la lectura es solo con las bandas provisionales.'
  } La volatilidad pasada no garantiza la futura.`;

// --- Las métricas comparadas ---

/** El valor de una métrica: texto y, en la máxima caída, una segunda línea con la recuperación */
export interface ValorMetrica {
  texto: string;
  detalle?: string;
}

export interface FilaMetricaComparada {
  etiqueta: string;
  ayuda: string;
  valor: (m: MetricasHistorico) => ValorMetrica;
}

/** Rentabilidad, volatilidad, máxima caída y mejor y peor año de cada distribución en el mismo periodo */
export const FILAS_METRICAS: readonly FilaMetricaComparada[] = [
  {
    etiqueta: 'En el periodo',
    ayuda: 'Cuánto cambió de punta a punta.',
    valor: (m) => ({ texto: fmtPctSigno(m.acumulada) }),
  },
  {
    etiqueta: 'Efectiva anual',
    ayuda: 'La misma variación llevada a un año; con menos de un año de datos no se calcula.',
    valor: (m) => ({ texto: fmtPctSigno(m.anual) }),
  },
  {
    etiqueta: 'Volatilidad anual',
    ayuda: 'Cuánto se movió: la de «Volatilidad y perfil».',
    valor: (m) => ({ texto: fmtPct(m.volatilidad) }),
  },
  {
    etiqueta: 'Máxima caída',
    ayuda:
      'La mayor caída de su punto más alto al más bajo que vino después, y cuántos días tardó en volver a ese punto alto.',
    valor: (m) =>
      !m.caida
        ? { texto: '—' }
        : m.caida.caida >= 0
          ? { texto: 'Sin caídas' }
          : {
              texto: fmtPctSigno(m.caida.caida),
              detalle:
                m.caida.diasRecuperacion === null
                  ? 'sin recuperar'
                  : `se recuperó en ${m.caida.diasRecuperacion} d`,
            },
  },
  {
    etiqueta: 'Mejor año',
    ayuda: 'El año calendario completo del periodo en que más subió.',
    valor: (m) => ({ texto: m.mejor ? `${m.mejor.anio}: ${fmtPctSigno(m.mejor.cambio)}` : '—' }),
  },
  {
    etiqueta: 'Peor año',
    ayuda: 'El año calendario completo del periodo en que menos subió o más cayó.',
    valor: (m) => ({ texto: m.peor ? `${m.peor.anio}: ${fmtPctSigno(m.peor.cambio)}` : '—' }),
  },
];

export const CAPTION_METRICAS = 'Métricas de cada distribución en el periodo';
export const COLUMNA_DATOS_PASADOS = 'Con datos pasados';

/** La nota de la tabla de métricas, con las fechas de la primera línea que las tenga */
export function notaMetricas(
  lineas: readonly LineaComparada[],
  metricas: Readonly<Record<string, MetricasHistorico | null>>,
): string {
  const alguna = lineas.map((l) => metricas[l.id]).find((m): m is MetricasHistorico => !!m);
  return `${alguna ? `Del ${fmtFecha(alguna.desde)} al ${fmtFecha(alguna.hasta)}, con` : 'Con'} los valores de unidad de Contigo y rebalanceo mensual a los mismos porcentajes. Mejor y peor año: años calendario completos del periodo (hacen falta dos; con 3 o 5 años los hay). «—»: sin datos suficientes.`;
}

/** El periodo de la simulación (1, 3 o 5 años), compartido por la volatilidad, las métricas y la gráfica */
export { VENTANAS_HISTORICO };
export const ARIA_SELECTOR_VENTANA = 'Periodo';
