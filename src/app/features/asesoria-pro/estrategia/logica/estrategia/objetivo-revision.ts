// Lógica de «Objetivos» (ObjetivoRevision de Wealth Navigator, 1 de diciembre de 2026): asociar la revisión a un objetivo
// del cliente, opcional. Se elige uno de los objetivos que ya tiene registrados o se crea uno con tipo, meta y fecha. Con
// meta y fecha muestra cuánto representa hoy el saldo de los contratos marcados frente a la meta y cuánto tiempo falta:
// una comparación de hoy, sin proyectar rentabilidad ni calcular aportes. El horizonte del objetivo se ve también en
// Alternativas. Sin la plantilla.
import type { ObjetivoRevision } from '../../interfaces/valores';
import { fmtP0 } from '../portafolios/analisis-ficha';
import { fmtFecha, fmtPesosCorto } from '../portafolios/formato';
import {
  avanceObjetivo,
  NOMBRE_HORIZONTE,
  textoPlazo,
  TIPOS_OBJETIVO,
  type TipoObjetivo,
} from './objetivo';

/**
 * Un objetivo que el cliente ya tiene registrado (los objetivos del cliente en WealthPlanning, solo lo que usa la revisión)
 */
export interface ObjetivoRegistrado {
  objectiveId: string;
  objectiveType: 'retiro-pension' | 'vivienda' | 'educacion' | 'liquidez' | 'patrimonio';
  description: string;
  targetAmount: number | null;
  /** yyyy-mm-dd */
  targetDate: string | null;
  status: 'activo' | 'cumplido' | 'abandonado';
}

/** Los objetivos registrados que se ofrecen: solo los activos */
export const registradosActivos = (objetivos: readonly ObjetivoRegistrado[]) =>
  objetivos.filter((o) => o.status === 'activo');

export const nombreTipo = (t: TipoObjetivo | null) =>
  TIPOS_OBJETIVO.find((x) => x.id === t)?.nombre ?? null;

/** Los tipos de objetivo de WealthPlanning en los de esta revisión */
const TIPO_REGISTRADO: Record<ObjetivoRegistrado['objectiveType'], TipoObjetivo> = {
  'retiro-pension': 'retiro',
  vivienda: 'vivienda',
  educacion: 'educacion',
  liquidez: 'emergencia',
  patrimonio: 'otro',
};

export function deRegistrado(o: ObjetivoRegistrado): ObjetivoRevision {
  const tipo = TIPO_REGISTRADO[o.objectiveType] ?? null;
  return {
    id: o.objectiveId,
    origen: 'registrado',
    tipo,
    nombre: o.description,
    meta: o.targetAmount,
    fecha: o.targetDate,
  };
}

/** «Pensión · 30 jun 2040»: el botón de un objetivo registrado */
export const textoRegistrado = (o: ObjetivoRegistrado) =>
  `${o.description}${o.targetDate ? ` · ${fmtFecha(o.targetDate)}` : ''}`;

/**
 * El objetivo nuevo con lo que escribió el asesor. `id`: único en la conversación (en Wealth Navigator,
 * `nuevo-${Date.now()}`); `meta`: en pesos, como texto
 */
export function objetivoNuevo(e: {
  id: string;
  tipo: TipoObjetivo;
  nombre: string;
  meta: string;
  fecha: string;
}): ObjetivoRevision {
  const n = Number(e.meta);
  return {
    id: e.id,
    origen: 'nuevo',
    tipo: e.tipo,
    nombre: e.nombre.trim() || nombreTipo(e.tipo) || 'Objetivo',
    meta: n > 0 ? n : null,
    fecha: e.fecha || null,
  };
}
export const MAX_NOMBRE_OBJETIVO = 80;
export const TIPO_OBJETIVO_INICIAL: TipoObjetivo = 'retiro';

export const TEXTOS_OBJETIVO = {
  registrados: 'Sus objetivos registrados',
  crearOtro: 'Crear otro objetivo',
  crear: 'Crear un objetivo con el cliente',
  ariaTipo: 'Tipo de objetivo',
  nombre: 'Nombre (opcional)',
  meta: 'Monto',
  fecha: 'Plazo',
  // Antes: plazo con fecha exacta (input date); ahora en años o meses desde hoy
  ariaPlazo: 'Plazo en años o meses',
  ariaUnidad: 'Unidad del plazo',
  anios: 'Año',
  meses: 'Mes',
  cancelar: 'Cancelar',
  asociar: 'Asociar este objetivo',
  quitar: 'Quitar el objetivo',
  sinMeta: 'Sin meta en pesos.',
} as const;

export type UnidadPlazo = 'anios' | 'meses';

/** La fecha (yyyy-mm-dd) a `n` años o meses de `hoy`; null si no hay plazo válido */
export function fechaDePlazo(hoy: string, n: number, unidad: UnidadPlazo): string | null {
  if (!(n > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(hoy)) return null;
  const [a, m, d] = hoy.split('-').map(Number);
  const meses = unidad === 'anios' ? Math.round(n * 12) : Math.round(n);
  const total = m - 1 + meses;
  const anio = a + Math.floor(total / 12);
  const mes = (total % 12) + 1;
  const dia = Math.min(d, new Date(Date.UTC(anio, mes, 0)).getUTCDate());
  const dos = (x: number) => String(x).padStart(2, '0');
  return `${anio}-${dos(mes)}-${dos(dia)}`;
}

/** El texto del botón para crear: «Crear otro objetivo» si ya tiene registrados */
export const textoCrearObjetivo = (registrados: number) =>
  registrados ? TEXTOS_OBJETIVO.crearOtro : TEXTOS_OBJETIVO.crear;

/** Lo que muestra el objetivo asociado. `hoy`: yyyy-mm-dd */
export interface VistaAvance {
  nombre: string;
  /** El tipo, si no es el mismo nombre */
  tipo: string | null;
  /** Ancho de la barra (0–100) y su etiqueta; null sin meta */
  barra: { ancho: number; aria: string } | null;
  /** El saldo frente a la meta por partes (las cifras van resaltadas); null sin meta */
  meta: { saldo: string; pct: string; meta: string; resto: string } | null;
  plazo: string;
  nota: string;
}

export function vistaAvance(objetivo: ObjetivoRevision, saldo: number, hoy: string): VistaAvance {
  const a = avanceObjetivo(objetivo, saldo, hoy);
  const tipo = nombreTipo(objetivo.tipo);
  return {
    nombre: objetivo.nombre,
    tipo: tipo && tipo !== objetivo.nombre ? tipo : null,
    barra:
      a.pct !== null
        ? {
            ancho: Math.min(100, a.pct),
            aria: `El saldo de hoy es el ${fmtP0(a.pct)} de la meta`,
          }
        : null,
    meta:
      a.pct !== null
        ? {
            saldo: fmtPesosCorto(saldo),
            pct: fmtP0(a.pct),
            meta: fmtPesosCorto(objetivo.meta),
            resto: a.faltante ? ` Le faltan ${fmtPesosCorto(a.faltante)}.` : ' Ya la cubre.',
          }
        : null,
    plazo:
      a.meses === null
        ? 'Sin fecha.'
        : a.meses < 0
          ? `La fecha (${fmtFecha(objetivo.fecha!)}) ya pasó: vale la pena actualizarla con el cliente.`
          : `Para el ${fmtFecha(objetivo.fecha!)}: faltan ${textoPlazo(a.meses)}, ${NOMBRE_HORIZONTE[a.horizonte!]}.`,
    nota: `Compara el saldo de hoy con la meta: no proyecta rentabilidad ni calcula aportes.${objetivo.origen === 'nuevo' ? ' Queda en esta conversación.' : ''}`,
  };
}

/** «Hoy tiene $X en los contratos marcados: el Y % de la meta de $Z. Le faltan $W.» (en texto plano) */
export const textoAvanceMeta = (m: NonNullable<VistaAvance['meta']>) =>
  `Hoy tiene ${m.saldo} en el contrato elegido: el ${m.pct} de la meta de ${m.meta}.${m.resto}`;
