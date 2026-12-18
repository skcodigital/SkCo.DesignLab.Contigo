import { EdicionSemanal, Novedad, Semana, TipoNovedad } from '../interfaces/novedad';

export type FiltroNovedad = 'Todas' | TipoNovedad;

export const FILTROS: readonly FiltroNovedad[] = ['Todas', 'Nuevo', 'Mejora', 'Corrección'];

export interface GrupoNovedades {
  readonly edicion: EdicionSemanal;
  readonly novedades: readonly Novedad[];
}

/** Novedades del tipo elegido, agrupadas por edición semanal (sin grupos vacíos). */
export function agruparNovedades(
  novedades: readonly Novedad[],
  ediciones: readonly EdicionSemanal[],
  filtro: FiltroNovedad,
): GrupoNovedades[] {
  return ediciones
    .map((edicion) => ({
      edicion,
      novedades: novedades.filter(
        (n) => n.semana === edicion.semana && (filtro === 'Todas' || n.tipo === filtro),
      ),
    }))
    .filter((g) => g.novedades.length > 0);
}

export function deLaSemana(novedades: readonly Novedad[], semana: Semana): Novedad[] {
  return novedades.filter((n) => n.semana === semana);
}

/** La primera que el asesor no ha visto; si ya vio todas, la primera. */
export function primeraSinVer(
  novedades: readonly Novedad[],
  vistas: ReadonlySet<string>,
): Novedad | undefined {
  return novedades.find((n) => !vistas.has(n.id)) ?? novedades[0];
}

/** Lee lo guardado y deja solo ids de novedades que existen. */
export function sanearVistas(guardado: unknown, novedades: readonly Novedad[]): Set<string> {
  if (!Array.isArray(guardado)) return new Set();
  const ids = new Set(novedades.map((n) => n.id));
  return new Set(guardado.filter((id): id is string => typeof id === 'string' && ids.has(id)));
}

/** «Menú lateral › Mis clientes» */
export function textoDonde(n: Novedad): string {
  return n.donde.join(' › ');
}

/** Número de la novedad en su edición: «01», «02»… */
export function numero(i: number): string {
  return String(i + 1).padStart(2, '0');
}
