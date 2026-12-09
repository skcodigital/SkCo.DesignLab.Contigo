/** Módulos que el asesor puede tener en su pantalla de inicio (Figma Portal Contigo · Dashboard · Onboarding). */
export type ModuloId = 'planeacion' | 'informe' | 'herramientas' | 'agenda' | 'oportunidades' | 'carrera' | 'logros';

export type EstadoModulo = 'nuevo' | 'actual' | 'pronto';

export interface ModuloDashboard {
  readonly id: ModuloId;
  readonly titulo: string;
  readonly emoji: string;
  /** Tarjeta de la modal */
  readonly descripcion: string;
  readonly ejemplo: string;
  /** Previsualización */
  readonly previa: string;
  /** Imagen de la previsualización (Figma; en producción serán GIF) y su encuadre */
  readonly imagen?: { readonly src: string; readonly ancho: string; readonly alto: string; readonly x: string; readonly y: string };
  /** Nuevo (tag azul), actual o pronto (aún no ha salido: tag «Pronto» y bloqueado en la modal) */
  readonly estado: EstadoModulo;
  /** Ya construido en el lab (los demás muestran «en construcción») */
  readonly construido: boolean;
}

export const MODULOS: readonly ModuloDashboard[] = [
  // Primero los nuevos, luego los actuales y de últimos los que aún no han salido («Pronto»)
  {
    id: 'logros',
    estado: 'nuevo',
    titulo: 'Logros',
    emoji: '🚀',
    descripcion: 'Visualiza tu desempeño mensual.',
    ejemplo: 'Ej: Venta neta',
    previa: 'Resumen rápido del Balance Score Card.',
    imagen: { src: 'assets/dash/modulos/prev-logros.png', ancho: '102.94%', alto: '113.34%', x: '-0.68%', y: '-1.1%' },
    construido: true,
  },
  {
    id: 'herramientas',
    estado: 'actual',
    titulo: 'Herramientas',
    emoji: '🧩',
    descripcion: 'Accesos a recursos de comerciales.',
    ejemplo: 'Ej: Simuladores',
    previa: 'Configura enlaces que desees tener a la mano.',
    imagen: { src: 'assets/dash/modulos/prev-herramientas.png', ancho: '103.62%', alto: '155.17%', x: '-2.26%', y: '-7.01%' },
    construido: false,
  },
  {
    id: 'agenda',
    estado: 'actual',
    titulo: 'Agenda',
    emoji: '🗓️',
    descripcion: 'Sincroniza y visualiza tu agenda.',
    ejemplo: 'Ej: Reunión con cliente',
    previa: 'Organiza tu tiempo sincronizando tu calendario favorito.',
    imagen: { src: 'assets/dash/modulos/prev-agenda.png', ancho: '101.58%', alto: '155.48%', x: '-0.9%', y: '-33.26%' },
    construido: false,
  },
  {
    id: 'planeacion',
    estado: 'pronto',
    titulo: 'Planeación Pro',
    emoji: '🎯',
    descripcion: 'Tus misiones de la semana.',
    ejemplo: 'Ej: Acompañamiento al retirar',
    previa: 'Organiza tu semana con las misiones de Planeación Pro.',
    construido: true,
  },
  {
    id: 'informe',
    estado: 'pronto',
    titulo: 'Informe económico',
    emoji: '📈',
    descripcion: 'Reportes financieros del día.',
    ejemplo: 'Ej: Pacto comercial 🇺🇸',
    previa: 'Actualízate con información sobre el mercado financiero.',
    imagen: { src: 'assets/dash/modulos/prev-informe.png', ancho: '100%', alto: '100%', x: '0', y: '0' },
    construido: false,
  },
  {
    id: 'oportunidades',
    estado: 'pronto',
    titulo: 'Oportunidades',
    emoji: '⭐',
    descripcion: 'Alertas claves con tu cliente.',
    ejemplo: 'Ej: Cross-Sell con MFUND',
    previa: 'Alertas y accionables claves para tu asesoría con clientes.',
    imagen: { src: 'assets/dash/modulos/prev-oportunidades.png', ancho: '100%', alto: '100%', x: '0', y: '0' },
    construido: false,
  },
  {
    id: 'carrera',
    estado: 'pronto',
    titulo: 'Carrera de los mejores',
    emoji: '🏆',
    descripcion: 'Seguimiento al ranking de la carrera.',
    ejemplo: 'Ej: ¡Estás a 5 posiciones del #1!',
    previa: 'Mantente al tanto del ranking de la carrera.',
    imagen: { src: 'assets/dash/modulos/prev-carrera.png', ancho: '104.3%', alto: '153.26%', x: '-2.04%', y: '-32.16%' },
    construido: false,
  },
];

/** Lo que el lab mostraba antes de personalizar */
export const MODULOS_INICIALES: readonly ModuloId[] = ['planeacion', 'logros'];

export function moduloPorId(id: ModuloId): ModuloDashboard {
  return MODULOS.find((m) => m.id === id)!;
}
