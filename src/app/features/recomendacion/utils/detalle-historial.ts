import { formatDate } from '@angular/common';
import { TEXTOS } from '../constants/textos';
import type {
  DecisionCliente,
  EstadoRecomendacion,
  RecomendacionRp,
  VistaRecomendacion,
} from '../interfaces/recomendacion';
import { nombreClienteDe } from '../state/recomendacion.store';

/** Historial de la Recomendación profesional: filtro por periodo, buscador, etiquetas y fechas (sin estado). */

export type FiltroPeriodo = 'all' | '30d' | '3m' | '1y';

export const OPCIONES_PERIODO: readonly { id: FiltroPeriodo; etiqueta: string }[] = (
  ['all', '30d', '3m', '1y'] as const
).map((id) => ({ id, etiqueta: TEXTOS.periodos[id] }));

/**
 * Producción guarda las fechas en UTC y las serializa sin zona («2026-09-09T15:00:00»): se leen como UTC para
 * que se muestren en la hora local.
 */
export function comoFechaUtc(valor: string): Date {
  const conZona = /Z$|[+-]\d{2}:?\d{2}$/.test(valor);
  return new Date(conZona ? valor : `${valor}Z`);
}

const DIA_MS = 24 * 60 * 60 * 1000;

/** Desde cuándo cuenta un periodo (30, 90 o 365 días hacia atrás) */
export function inicioPeriodoMs(periodo: Exclude<FiltroPeriodo, 'all'>, ahoraMs: number): number {
  const dias = periodo === '30d' ? 30 : periodo === '3m' ? 90 : 365;
  return ahoraMs - dias * DIA_MS;
}

/** Las del periodo (por la última modificación), de la más reciente a la más antigua */
export function filtrarPorPeriodo(
  items: readonly RecomendacionRp[],
  periodo: FiltroPeriodo,
  ahoraMs: number,
): RecomendacionRp[] {
  const enPeriodo =
    periodo === 'all'
      ? [...items]
      : items.filter(
          (r) => comoFechaUtc(r.modificada).getTime() >= inicioPeriodoMs(periodo, ahoraMs),
        );
  return enPeriodo.sort(
    (a, b) => comoFechaUtc(b.modificada).getTime() - comoFechaUtc(a.modificada).getTime(),
  );
}

/** Buscador de la página del menú: nombre, apellido, número de documento o folio del futuro cliente */
export function buscarEnHistorial(
  items: readonly RecomendacionRp[],
  termino: string,
): RecomendacionRp[] {
  const t = termino.trim().toLowerCase();
  if (!t) return [...items];
  return items.filter((r) => {
    const id = r.respuestas.identification;
    return [r.folio, id?.clientFirstName, id?.clientLastName, id?.clientDocNumber]
      .filter((v): v is string => !!v)
      .some((v) => v.toLowerCase().includes(t));
  });
}

/**
 * La decisión del cliente como la guarda producción: vacía mientras no se haya guardado el paso de la decisión, que
 * la ruta FastTrack nunca pasa.
 */
export type DecisionHistorial = DecisionCliente | '';

export function decisionHistorial(r: RecomendacionRp): DecisionHistorial {
  const d = r.respuestas.selection?.clientDecision;
  return d === 'accepted' ? 'Aceptada' : d === 'rejected' ? 'NoAceptada' : '';
}

export type ColorEtiqueta = 'info' | 'teal' | 'success' | 'warning' | 'danger' | 'gray';

export interface Etiqueta {
  color: ColorEtiqueta;
  texto: string;
}

/** Borrador en progreso, Finalizada lista para radicar, Radicada es el estado final */
export function etiquetaEstado(estado: EstadoRecomendacion | string): Etiqueta {
  switch (estado) {
    case 'Borrador':
      return { color: 'info', texto: TEXTOS.estadoBorrador };
    case 'Finalizada':
      return { color: 'teal', texto: estado };
    case 'Radicada':
      return { color: 'success', texto: estado };
    default:
      return { color: 'gray', texto: estado };
  }
}

export function etiquetaDecision(decision: DecisionHistorial): Etiqueta {
  if (decision === 'Aceptada') return { color: 'success', texto: TEXTOS.decisiones.Aceptada };
  if (decision === 'NoAceptada') return { color: 'warning', texto: TEXTOS.decisiones.NoAceptada };
  return { color: 'danger', texto: TEXTOS.decisiones.sinDecision };
}

/**
 * «9 de September de 2026 • 10:12 AM»: el formato del pipe `date` de producción, que no registra un locale y por eso
 * sale en inglés (en-US). `zona` solo para las pruebas (por defecto, la hora local del navegador).
 */
export function fechaHistorial(valor: string, zona?: string): string {
  return formatDate(comoFechaUtc(valor), "d 'de' MMMM 'de' y • h:mm a", 'en-US', zona);
}

/** Una fila del historial ya lista para pintar */
export interface FilaHistorial {
  id: string;
  /** Desde la ficha: la fecha de la última modificación; desde el menú: el nombre del futuro cliente */
  titulo: string;
  folio: string;
  estado: Etiqueta;
  decision: Etiqueta;
}

export function filaHistorial(
  r: RecomendacionRp,
  vista: VistaRecomendacion,
  zona?: string,
): FilaHistorial {
  return {
    id: r.id,
    titulo: vista === 'asesor' ? nombreClienteDe(r).trim() : fechaHistorial(r.modificada, zona),
    folio: r.folio,
    estado: etiquetaEstado(r.estado),
    decision: etiquetaDecision(decisionHistorial(r)),
  };
}
