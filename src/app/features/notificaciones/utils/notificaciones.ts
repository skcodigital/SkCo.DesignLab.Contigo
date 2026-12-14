import { RUTAS } from '@core/constants/rutas';
import type { RecomendacionRp } from '@features/recomendacion/interfaces/recomendacion';
import { nombreClienteDe } from '@features/recomendacion/state/recomendacion.store';
import { fechaHistorial } from '@features/recomendacion/utils/detalle-historial';
import { TEXTOS } from '../constants/textos';
import type { FiltroNotificaciones, Notificacion, OrdenNotificaciones } from '../interfaces/notificacion';

/** Id estable de la alerta de una recomendación pendiente (sirve para recordar si ya se leyó). */
export const idAlertaRp = (r: RecomendacionRp): string => `rp-pendiente-${r.id}`;

/**
 * Alertas del asesor: una por cada recomendación que la operativa le asignó y sigue pendiente de aprobación.
 * Al aprobarla deja de estar pendiente y la alerta desaparece. Más recientes primero.
 */
export function alertasRecomendacion(registros: readonly RecomendacionRp[], asesor: string): Notificacion[] {
  return registros
    .filter((r) => r.estado === 'PendienteAprobacion' && r.asignadoA === asesor)
    .map((r): Notificacion => {
      const cliente = nombreClienteDe(r).trim() || 'tu cliente';
      return {
        id: idAlertaRp(r),
        tipo: 'recomendacion' as const,
        titulo: TEXTOS.recomendacion.titulo,
        texto: `${r.asesor} te asignó la recomendación ${r.folio} de ${cliente} para que la revises y la apruebes.`,
        fecha: r.modificada,
        destino: r.clienteSkandia
          ? { ruta: `/${RUTAS.ficha}`, query: { tab: 'recomendacion', rp: r.id } }
          : { ruta: `/${RUTAS.recomendacion}`, query: { rp: r.id } },
      };
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/** Lo que muestra la página: filtro de leídas, búsqueda en título y texto, y orden por fecha. */
export function filtrarNotificaciones(
  lista: readonly Notificacion[],
  leidas: ReadonlySet<string>,
  filtro: FiltroNotificaciones,
  termino: string,
  orden: OrdenNotificaciones,
): Notificacion[] {
  const t = normalizar(termino.trim());
  return lista
    .filter((n) => (filtro === 'todas' ? true : filtro === 'leidas' ? leidas.has(n.id) : !leidas.has(n.id)))
    .filter((n) => !t || normalizar(`${n.titulo} ${n.texto}`).includes(t))
    .sort((a, b) => (orden === 'recientes' ? b.fecha.localeCompare(a.fecha) : a.fecha.localeCompare(b.fecha)));
}

/**
 * Fecha de la alerta igual que en el historial de recomendaciones («3 de diciembre de 2026 • 5:41 a. m.»): las fechas
 * vienen en UTC y se muestran en la hora local. `zona` solo para las pruebas.
 */
export const fechaNotificacion = (iso: string, zona?: string): string => fechaHistorial(iso, zona);

const normalizar = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
