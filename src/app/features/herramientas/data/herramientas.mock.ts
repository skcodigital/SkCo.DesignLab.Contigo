// Catálogo de herramientas (menú Comercial → Herramientas), con el diseño de «Simuladores».
// Las herramientas son las del menú actual de Contigo; las descripciones son de ejemplo.

export type CategoriaHerramienta = 'gestion' | 'formacion' | 'comunicacion';
export type FiltroHerramienta = 'todo' | CategoriaHerramienta;

export interface Herramienta {
  readonly id: string;
  readonly titulo: string;
  readonly descripcion: string;
  readonly categoria: CategoriaHerramienta;
  /** Ilustración en `public/assets/herramientas/`. */
  readonly ilustracion: string;
  readonly nuevo?: boolean;
}

export const FILTROS: readonly (readonly [FiltroHerramienta, string])[] = [
  ['todo', 'Todo'],
  ['gestion', 'Gestión'],
  ['formacion', 'Formación'],
  ['comunicacion', 'Comunicación'],
];

export const HERRAMIENTAS: readonly Herramienta[] = [
  {
    id: 'balance-score-card',
    titulo: 'Balance Score Card',
    descripcion: 'Consulta el avance de tus indicadores y metas comerciales.',
    categoria: 'gestion',
    ilustracion: 'assets/herramientas/balance-score-card.svg',
  },
  {
    id: 'link-4x1000',
    titulo: 'Link 4x1000 gerenciales',
    descripcion: 'Accede a los enlaces del 4x1000 para las cuentas gerenciales.',
    categoria: 'gestion',
    ilustracion: 'assets/herramientas/link-4x1000.svg',
  },
  {
    id: 'universidad',
    titulo: 'Universidad',
    descripcion: 'Fortalece tus conocimientos con los cursos y rutas de formación de Skandia.',
    categoria: 'formacion',
    ilustracion: 'assets/herramientas/universidad.svg',
  },
  {
    id: 'tula-digital',
    titulo: 'Tula Digital',
    descripcion: 'Encuentra el material comercial digital para compartir con tus clientes.',
    categoria: 'comunicacion',
    ilustracion: 'assets/herramientas/tula-digital.svg',
  },
  {
    id: 'herramientas-comerciales',
    titulo: 'Herramientas comerciales',
    descripcion: 'Accede a los recursos de apoyo para preparar tus reuniones con clientes.',
    categoria: 'comunicacion',
    ilustracion: 'assets/herramientas/herramientas-comerciales.svg',
  },
  {
    id: 'eventos-skandia',
    titulo: 'Eventos Skandia',
    descripcion: 'Consulta los próximos eventos de Skandia y agenda tu participación.',
    categoria: 'formacion',
    ilustracion: 'assets/herramientas/eventos-skandia.svg',
  },
  {
    id: 'whatsapp',
    titulo: 'Whatsapp',
    descripcion: 'Comunícate con tus clientes de forma rápida y cercana por WhatsApp.',
    categoria: 'comunicacion',
    ilustracion: 'assets/herramientas/whatsapp.svg',
  },
  {
    id: 'conflicto-interes',
    titulo: 'Conflicto de interés',
    descripcion: 'Declara y consulta tus situaciones de conflicto de interés.',
    categoria: 'gestion',
    ilustracion: 'assets/herramientas/conflicto-interes.svg',
  },
  {
    id: 'skandia-channel',
    titulo: 'Skandia Channel',
    descripcion: 'Mira los contenidos en video de Skandia para tu día a día comercial.',
    categoria: 'formacion',
    ilustracion: 'assets/herramientas/skandia-channel.svg',
  },
];
