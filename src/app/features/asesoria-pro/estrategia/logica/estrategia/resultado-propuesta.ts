// Lógica de lo que comparten los dos caminos de Alternativas (ResultadoPropuesta de Wealth Navigator, 1 de diciembre de
// 2026; lote 3 de la validación con asesores): lo que el cliente tiene hoy frente a una distribución (portafolios con sus
// porcentajes). Arriba, el aviso de que es una simulación y, si no corresponde a su perfil, la alerta; luego la
// composición por clase de activo con la torta de Monitor, qué saldría y qué entraría de cada portafolio, y el riesgo y
// el comportamiento con datos pasados (volatilidad en el termómetro de Monitor, métricas y gráfica). Todo sale de las
// fichas guardadas y del valor de unidad de cada portafolio: no es una proyección ni una recomendación. Sin la plantilla.
import {
  composicionCliente,
  type ComposicionCliente,
  type FichaAnalizada,
} from '../portafolios/composicion-cliente';
import type { DatosAlternativas } from './alternativas';
import { refPortafolio } from './comparador';
import type { LineaComparada } from './comparacion';
import type { LineaPesos } from './historico';
import type { DatosHistoricos } from './historicos';
import { movimientosDistribucion, type Movimientos } from './movimientos';
import { lecturaPerfil, type LecturaPerfil } from './perfil-volatilidad';
import type { Pesos } from './propuesta';
import { combinar, REPARTO_VACIO, type Reparto } from './reparto';

export type Dimension = 'clase' | 'zona' | 'moneda';

/** La composición de una distribución por las fichas de sus portafolios (sin ficha: «sin el dato») */
export function repartoDePesos(
  d: Pick<DatosAlternativas, 'alternativa'>,
  pesos: Pesos,
  dim: Dimension,
): Reparto {
  return combinar(
    Object.entries(pesos).map(([id, pct]) => ({
      reparto: d.alternativa(refPortafolio(id))?.[dim] ?? REPARTO_VACIO,
      pct,
    })),
  );
}

/** Saldos con que se dibuja una distribución sin saldo propio (aportes futuros): solo cuentan las proporciones */
const ESCALA = 10_000;

/** La composición por clase de activo de unos saldos por portafolio, con la función de Monitor */
export function composicionDe(
  numero: string,
  saldos: Readonly<Record<string, number>>,
  fichas: ReadonlyMap<string, FichaAnalizada>,
): ComposicionCliente {
  return composicionCliente(
    [
      {
        numero,
        nombre: numero,
        portafolios: Object.entries(saldos)
          .filter(([, s]) => s > 0)
          .map(([id, saldo]) => ({ id: id.toUpperCase(), saldo })),
      },
    ],
    fichas,
    'clase',
  );
}

/** Una línea de la comparación, con sus pesos para la simulación */
export type LineaResultado = LineaComparada & LineaPesos;

/** Las dos líneas: lo de hoy (punteada) y la distribución */
export const lineasResultado = (
  hoy: Pesos,
  propuesta: Pesos,
  tituloHoy: string,
  titulo: string,
): LineaResultado[] => [
  { id: 'hoy', nombre: tituloHoy, pesos: hoy, color: 'var(--muted-foreground)', punteada: true },
  { id: 'propuesta', nombre: titulo, pesos: propuesta, color: 'var(--primary)' },
];

/**
 * Lo que la plantilla muestra. `h`: la simulación (historicosDe con lineasResultado), o null mientras se consultan los
 * valores de unidad. `conCambios`: comparar con lo invertido hoy (qué saldría y qué entraría); no aplica a los aportes
 * futuros, que no cambian lo invertido
 */
export interface VistaResultado {
  /** La simulación se armó: se ven la volatilidad y las métricas (si no, la gráfica dice por qué) */
  armada: boolean;
  volPropuesta: number | null;
  lectura: LecturaPerfil;
  compHoy: ComposicionCliente;
  compPropuesta: ComposicionCliente;
  /** null en los aportes futuros */
  mov: Movimientos | null;
}

export function vistaResultado(e: {
  d: Pick<DatosAlternativas, 'referencia' | 'analizadas'>;
  h: DatosHistoricos | null;
  saldos: Readonly<Record<string, number>>;
  propuesta: Pesos;
  conCambios: boolean;
}): VistaResultado {
  const { d, h, saldos, propuesta, conCambios } = e;
  const armada =
    !!h && h.estado === 'ok' && !h.error && !!h.alineados && !h.alineados.sinSerie.length;
  const volPropuesta = h?.metricas['propuesta']?.volatilidad ?? null;
  const total = Object.values(saldos).reduce((t, s) => t + Math.max(0, s), 0);
  const suma = Object.values(propuesta).reduce((t, p) => t + Math.max(0, p), 0);
  return {
    armada,
    volPropuesta,
    lectura: lecturaPerfil(volPropuesta, d.referencia),
    compHoy: composicionDe('hoy', saldos, d.analizadas),
    compPropuesta: composicionDe(
      'propuesta',
      Object.fromEntries(
        Object.entries(propuesta).map(([id, p]) => [
          id,
          conCambios && total > 0 && suma > 0 ? (total * p) / suma : p * ESCALA,
        ]),
      ),
      d.analizadas,
    ),
    mov: conCambios ? movimientosDistribucion(saldos, propuesta) : null,
  };
}

/** Las etiquetas de las barras bajo cada torta: Colombia o exterior y por moneda */
export const etiquetaBarraZona = (t: string) => `${t}, Colombia o exterior`;
export const etiquetaBarraMoneda = (t: string) => `${t}, por moneda`;

export const TITULO_HOY = 'Hoy';

export const BLOQUE_COMPOSICION = {
  titulo: 'Composición por clase de activo',
  descargable: 'composicion-hoy-y-distribucion',
  ayuda:
    'Como «En qué está invertido» del Monitor: el saldo de cada portafolio repartido según su ficha técnica guardada (o su informe mensual). En el centro, las clases agrupadas suman 100 %.',
} as const;

export const BLOQUE_MOVIMIENTOS = {
  titulo: 'Qué saldría y qué entraría',
  ayuda:
    'El saldo de hoy de cada portafolio frente al que tendría con esta distribución, si el cliente la decide.',
} as const;

export const BLOQUE_RIESGO = {
  titulo: 'Riesgo y comportamiento con datos pasados',
  descargable: 'riesgo-y-comportamiento-datos-pasados',
  ayuda:
    'Cómo se habrían movido las dos con los valores de unidad de sus portafolios en el periodo elegido.',
} as const;

export const CALCULANDO_RIESGO =
  'Calculando la volatilidad y las métricas con los valores de unidad…';
export const TITULO_VOLATILIDAD_PERFIL = 'Volatilidad y perfil';

export const FUENTE_RESULTADO =
  'Composición con las fichas técnicas e informes guardados; lo que no tiene ficha queda como «sin el dato». Saldos de Contigo';
export const PREFIJO_FUENTE_RESULTADO = 'saldos al';
