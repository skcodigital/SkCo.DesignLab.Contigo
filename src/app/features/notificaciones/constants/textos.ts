import type { FiltroNotificaciones } from '../interfaces/notificacion';

/** Textos visibles del módulo de notificaciones. */
export const TEXTOS = {
  panel: {
    titulo: 'Tus notificaciones',
    sinLeer: 'Sin leer',
    todas: 'Todas',
    verTodas: 'Ver todas las notificaciones',
    marcarTodas: 'Marcar todas como leídas',
  },
  vacio: {
    titulo: 'Sin notificaciones pendientes',
    texto: 'Por ahora, no tienes notificaciones por revisar. Te avisaremos cuando haya novedades en tu Portal Contigo.',
  },
  pagina: {
    inicio: 'Inicio',
    titulo: 'Notificaciones',
    descripcion: 'Consulta actualizaciones de tus clientes y de tu Portal Contigo.',
    seccion: 'Notificaciones',
    buscar: 'Busca notificaciones',
    recientes: 'Más recientes',
    antiguas: 'Más antiguas',
    sinResultados: 'No hay notificaciones que coincidan con tu búsqueda.',
  },
  recomendacion: {
    titulo: 'Recomendación pendiente de aprobación',
    etiqueta: 'Recomendación profesional',
  },
  nueva: 'Nueva',
} as const;

export const FILTROS: readonly (readonly [FiltroNotificaciones, string])[] = [
  ['todas', 'Todas las alertas'],
  ['sin-leer', 'Sin leer'],
  ['leidas', 'Leídas'],
];
