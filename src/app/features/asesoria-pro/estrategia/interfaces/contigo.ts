// Formas de los datos de Contigo que usa el journey «Revisión de estrategia de inversión» (contratos, puntos de los
// portafolios, fichas guardadas e indicadores de mercado). En el DesignLab no hay HTTP: los genera data/ con datos
// ficticios y estables.
import { FichaTecnica } from './ficha-tecnica';
import { Seccion } from './seccion';

export type PeriodoRango = `rango:${string}:${string}`;

/**
 * "ultimo": desde el último aporte o retiro. "ytd": el año corrido, desde el cierre del año anterior.
 */
export type PeriodoId = '3m' | '6m' | '12m' | '24m' | 'ytd' | 'inicio' | 'ultimo' | PeriodoRango;

/** Un contrato que el asesor ve */
export interface ContratoContigo {
  numero: string;
  producto: string;
  plan: string | null;
  saldo: number | null;
  nombre: string | null;
  /** Programa del contrato (solo pensión voluntaria: «Skandia Inversion Plus»…); null o ausente si no llegó */
  programa?: string | null;
  /** Perfil de riesgo declarado (solo pensión voluntaria: «MODERADO»); null o ausente si no llegó */
  perfil?: string | null;
  /** Rendimientos, capital y TIR (% EA) desde la apertura; null o ausente si no llegaron */
  desdeApertura?: {
    ganancia: number | null;
    capital?: number | null;
    tirPct: number | null;
    consolidadaPct?: number | null;
    /** Día en que se abrió el contrato (yyyy-mm-dd); null o ausente si no se sabe */
    apertura?: string | null;
  } | null;
}

export interface PuntoSerie {
  /** yyyy-mm-dd */
  fecha: string;
  valorUnidad: number | null;
  valorUnidadNormalizado: number | null;
  saldo: number | null;
}

/** Un aporte o un retiro de un portafolio en el periodo, como lo muestra el Monitor */
export interface MovimientoPortafolio {
  /** yyyy-mm-dd */
  fecha: string;
  tipo: 'aporte' | 'retiro';
  /** En pesos, siempre positivo */
  monto: number;
  /** Unidades que compró o vendió; null si Contigo no las entregó */
  unidades: number | null;
  /** Valor de la unidad en pesos ese día; null si Contigo no lo entregó */
  valorUnidad: number | null;
  /** El contrato donde se hizo */
  contrato: string;
}

/** Un portafolio de un contrato en un periodo: serie del periodo y métricas de Contigo */
export interface PortafolioContigo {
  id: string;
  nombre: string;
  producto: string | null;
  serie: PuntoSerie[];
  saldoInicial: number | null;
  saldoFinal: number | null;
  aportes: number | null;
  retiros: number | null;
  ganancia: number | null;
  /** TIR efectiva anual en % */
  tirPct: number | null;
  primeraCompra: string | null;
  fechaCorte: string | null;
  /** Los aportes y retiros del periodo, en orden de fecha; ausente si Contigo no los entregó */
  movimientos?: MovimientoPortafolio[];
  /**
   * Marca de venta de Contigo de hoy: true, hoy se pueden vender sus unidades; false, cerrado; null o ausente, sin marca
   * (con varios contratos, la que traen todos: marcaConsolidada)
   */
  disponible?: boolean | null;
}

export interface PuntosContigo {
  periodo: PeriodoId;
  desde: string | null;
  hasta: string;
  portafolios: Seccion<PortafolioContigo[]>;
}

/** Comparar: divisa y mercado van por precio; tasa y cdt se acumulan día a día */
export type GrupoComparable = 'tasa' | 'cdt' | 'mercado' | 'divisa' | 'mezcla';
export type Naturaleza = 'precio' | 'tasa';

export interface Comparable {
  /** ind:US$, mer:SP500, cdt:70 */
  id: string;
  grupo: GrupoComparable;
  nombre: string;
  naturaleza: Naturaleza;
  /** Último dato de la barra de mercados de Monitor; null si no viene de ahí */
  ultimo: {
    fecha: string | null;
    valor: number | null;
    variacionMensual: number | null;
    variacionAnual: number | null;
  } | null;
}

export interface CatalogoComparables {
  indicadores: Seccion<Comparable[]>;
  mercados: Seccion<Comparable[]>;
  cdts: Seccion<Comparable[]>;
  /** Mezclas Invested (perfiles de Mfund2) */
  mezclas?: Seccion<Comparable[]>;
}

export interface SerieComparable {
  id: string;
  nombre: string;
  naturaleza: Naturaleza;
  /** Serie diaria; vacía en los mercados, que solo traen métricas por periodo */
  puntos: { fecha: string; valor: number }[];
  /** Variación y TEA (en fracción) de 30, 90, 180 y 365 días: solo mercados */
  periodos?: { dias: number; cambio: number; ea: number | null }[];
}

/** Una ficha técnica guardada (leída por un administrador en el laboratorio) */
export interface FichaGuardada {
  portafolio: string;
  sha256: string;
  fuente: 'ContigoAI' | 'origen';
  /** Ficha técnica o, si el portafolio no tiene, su informe mensual (también en `ficha.tipoDocumento`) */
  tipoDocumento?: 'ficha_tecnica' | 'informe_mensual';
  /** Cuándo se leyó (ISO) */
  leidaEn: string;
  ficha: FichaTecnica & { corte: string };
}

/** La ficha vigente guardada de cada portafolio pedido y cuáles no tienen */
export interface FichasCliente {
  fichas: FichaGuardada[];
  sinFicha: string[];
}
