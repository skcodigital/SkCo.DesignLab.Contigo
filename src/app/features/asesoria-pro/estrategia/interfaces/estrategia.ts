// Formas de los datos propios del journey «Revisión de estrategia de inversión»: perfil por contrato, Recomendaciones
// Profesionales, catálogo de portafolios Skandia, mezclas Invested y métricas. Todo es de solo lectura; lo que no llega
// se dice.
import { Seccion } from './seccion';

export interface PerfilContrato {
  numero: string;
  producto: string | null;
  plan: string | null;
  perfil: string | null;
  objetivo: string | null;
  horizonte: string | null;
  tolerancia: string | null;
  mezcla: string | null;
  invested: boolean | null;
}

export interface RecomendacionResumen {
  id: string;
  folio: string | null;
  fecha: string | null;
  estado: string | null;
  decisionCliente: string | null;
}

export interface DetalleRecomendacion extends RecomendacionResumen {
  perfil: string | null;
  ruta: string | null;
  categoria: string | null;
  mezclaAsignada: string | null;
  objetivo: string | null;
  plazo: string | null;
}

export interface PerfilEstrategia {
  contratos: Seccion<PerfilContrato[]>;
  recomendaciones: Seccion<RecomendacionResumen[]>;
  ultima: Seccion<DetalleRecomendacion>;
}

export interface FondoSkandia {
  id: string;
  nombre: string;
  clasificacion: string | null;
  perfil: string | null;
  ultimoValor: string | null;
}

export interface PesoMezcla {
  id: string | null;
  nombre: string;
  pct: number;
}

export interface MezclaInvested {
  id: string;
  nombre: string;
  pesos: Seccion<PesoMezcla[]>;
}

export interface AlternativasEstrategia {
  fondos: Seccion<FondoSkandia[]>;
  mezclas: Seccion<MezclaInvested[]>;
  pesosAl: string;
}

export type PeriodoMetricas = '1m' | '3m' | '6m' | 'ytd' | '12m' | '24m';

export interface ActivoMetricas {
  tipoActivo: 'portafolio_skandia' | 'mezcla';
  idReferencia: string;
}

export interface MetricaActivo extends ActivoMetricas {
  nombre: string | null;
  retorno: number | null;
  tea: number | null;
  volatilidad: number | null;
  ratioRetornoRiesgo: number | null;
}

export interface MetricasEstrategia {
  periodo: PeriodoMetricas;
  fechaCorte: string | null;
  activos: MetricaActivo[];
  noEncontrados: ActivoMetricas[];
}

/** Un portafolio del cliente en un contrato, con su saldo al final del periodo */
export interface PosicionCliente {
  contrato: string;
  nombreContrato: string;
  producto: string;
  portafolio: string;
  nombre: string;
  saldo: number;
  tirPct: number | null;
  aportes: number | null;
  retiros: number | null;
  ganancia: number | null;
  /** Marca de venta de Contigo: true, hoy se pueden vender sus unidades; false, cerrado; null o ausente, sin marca */
  disponible?: boolean | null;
}
