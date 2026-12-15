/** Segmentos de ruta de la app. Equivalen a los enlaces directos del prototipo (?p=…). */
export const RUTAS = {
  login: 'login',
  inicio: 'inicio',
  ficha: 'ficha',
  producto: 'producto',
  radiografia: 'radiografia',
  /** Monitor Contigo: `/monitor` (desde el menú Operativo) y `/ficha/monitor` (el del cliente, desde Productos). */
  monitor: 'monitor',
  /**
   * Recomendación profesional: `/recomendacion` (la del asesor, desde Afiliaciones → «Recomendación profesional 🏆»);
   * la del cliente es la pestaña «Recomendación Prof.» de la ficha.
   */
  recomendacion: 'recomendacion',
  /** Mis clientes: la cartera del asesor, desde el botón «Mis clientes» del menú lateral. */
  misClientes: 'mis-clientes',
  /** Simuladores: desde el menú Comercial → Simuladores. */
  simuladores: 'simuladores',
  simuladorConsolidacion: 'simuladores/consolidacion-deuda',
  simuladorLibertad: 'simuladores/libertad-financiera',
  /** Herramientas: desde el menú Comercial → Herramientas. */
  herramientas: 'herramientas',
  /** Herramientas de Operativo: desde el menú Operativo → Herramientas. */
  herramientasOperativo: 'operativo/herramientas',
  /** Vinculaciones Digitales: desde el menú Afiliaciones → Vinculaciones Digitales. */
  vinculaciones: 'vinculaciones',
  /** Centro de novedades «Lo nuevo en Contigo»: desde el módulo de Inicio (`?id=` abre la guía de esa novedad). */
  novedades: 'novedades',
  /** Notificaciones del asesor: desde «Ver todas las notificaciones» del panel de la campana. */
  notificaciones: 'notificaciones',
} as const;

/** Vista que se reabre al volver a la app en la misma sesión (sessionStorage `nc-vista`). */
export type VistaGuardada =
  | typeof RUTAS.inicio
  | typeof RUTAS.ficha
  | typeof RUTAS.radiografia
  | typeof RUTAS.monitor
  | typeof RUTAS.recomendacion;
