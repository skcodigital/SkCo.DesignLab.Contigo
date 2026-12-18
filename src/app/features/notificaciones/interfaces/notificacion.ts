/** Tipos de alerta del módulo de notificaciones. Por ahora solo la de Recomendación profesional. */
export type TipoNotificacion = 'recomendacion';

/** Una alerta del asesor (campana del header y página `/notificaciones`). */
export interface Notificacion {
  readonly id: string;
  readonly tipo: TipoNotificacion;
  readonly titulo: string;
  readonly texto: string;
  /** yyyy-mm-ddTHH:mm:ss */
  readonly fecha: string;
  /** A dónde lleva al tocarla: ruta y query params */
  readonly destino: { readonly ruta: string; readonly query: Readonly<Record<string, string>> };
}

/** Filtro de la página: todas, solo sin leer o solo leídas */
export type FiltroNotificaciones = 'todas' | 'sin-leer' | 'leidas';

/** Orden de la página por fecha */
export type OrdenNotificaciones = 'recientes' | 'antiguas';
