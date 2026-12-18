// Textos que arma el TS del historial y el detalle de la Recomendación profesional (los de producción, salvo los
// marcados como del laboratorio). El copy fijo de cada pantalla va en su template.

export const TEXTOS = {
  /** Opciones del filtro por periodo del historial */
  periodos: {
    all: 'Filtrar por',
    '30d': 'Últimos 30 días',
    '3m': 'Últimos 3 meses',
    '1y': 'Último año',
  },
  /** Etiqueta del estado en el historial (los demás estados se muestran tal cual) */
  estadoBorrador: 'En borrador',
  /** Decisión del cliente: sin decisión registrada es la ruta FastTrack */
  decisiones: {
    Aceptada: 'Aceptó recomendación',
    NoAceptada: 'Rechazó recomendación',
    sinDecision: 'Fast Track',
  },
  avisos: {
    correoEnviado: 'Correo enviado correctamente.',
    eliminada: 'Recomendación eliminada correctamente.',
    /** Del laboratorio: no hay PDF */
    sinDescargas: 'En el laboratorio no se descargan archivos',
  },
  eliminar: {
    titulo: '¿Eliminar esta recomendación?',
    descripcion: (folio: string) =>
      `Vas a eliminar el borrador Folio ${folio}. Esta acción no se puede deshacer.`,
    cancelar: 'Cancelar',
    confirmar: 'Eliminar',
  },
  /** Sin resultados en el buscador de la página del menú */
  sinResultados: (termino: string) => `No se encontraron resultados para "${termino}"`,
} as const;
