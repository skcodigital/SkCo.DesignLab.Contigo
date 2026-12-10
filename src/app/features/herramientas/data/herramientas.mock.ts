// Catálogos de herramientas (menús Comercial → Herramientas y Operativo → Herramientas), con el diseño de «Simuladores».
// Las herramientas son las del menú actual de Contigo; las descripciones son de ejemplo.

/** Sección del menú que abre la página: llega como `data` de la ruta. */
export type SeccionHerramientas = 'comercial' | 'operativo';

export type CategoriaHerramienta =
  | 'gestion'
  | 'formacion'
  | 'comunicacion'
  | 'operaciones'
  | 'facturacion'
  | 'registros';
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

const FILTROS_COMERCIAL: readonly (readonly [FiltroHerramienta, string])[] = [
  ['todo', 'Todo'],
  ['gestion', 'Gestión'],
  ['formacion', 'Formación'],
  ['comunicacion', 'Comunicación'],
];

const HERRAMIENTAS_COMERCIAL: readonly Herramienta[] = [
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

const FILTROS_OPERATIVO: readonly (readonly [FiltroHerramienta, string])[] = [
  ['todo', 'Todo'],
  ['operaciones', 'Operaciones'],
  ['facturacion', 'Facturación'],
  ['registros', 'Registros'],
];

const HERRAMIENTAS_OPERATIVO: readonly Herramienta[] = [
  {
    id: 'guia-operaciones',
    titulo: 'Guía de operaciones',
    descripcion: 'Consulta los procesos y los pasos para gestionar las operaciones de tus clientes.',
    categoria: 'operaciones',
    ilustracion: 'assets/herramientas/guia-operaciones.svg',
  },
  {
    id: 'facturas-gerenciales',
    titulo: 'Facturas gerenciales',
    descripcion: 'Consulta y descarga las facturas de las cuentas gerenciales.',
    categoria: 'facturacion',
    ilustracion: 'assets/herramientas/facturas-gerenciales.svg',
  },
  {
    id: 'registro-ais',
    titulo: 'Registro AIS',
    descripcion: 'Ingresa al registro AIS y consulta el estado de tus solicitudes.',
    categoria: 'registros',
    ilustracion: 'assets/herramientas/registro-ais.svg',
  },
];

export interface CatalogoHerramientas {
  /** Nombre de la sección en la miga de pan. */
  readonly seccion: string;
  readonly descripcion: string;
  readonly filtros: readonly (readonly [FiltroHerramienta, string])[];
  readonly herramientas: readonly Herramienta[];
}

export const CATALOGOS: Readonly<Record<SeccionHerramientas, CatalogoHerramientas>> = {
  comercial: {
    seccion: 'Comercial',
    descripcion: 'Encuentra los recursos que te ayudan a preparar, acompañar y cerrar tu gestión comercial con tus clientes.',
    filtros: FILTROS_COMERCIAL,
    herramientas: HERRAMIENTAS_COMERCIAL,
  },
  operativo: {
    seccion: 'Operativo',
    descripcion: 'Encuentra los recursos que te ayudan a gestionar la operación del día a día con tus clientes.',
    filtros: FILTROS_OPERATIVO,
    herramientas: HERRAMIENTAS_OPERATIVO,
  },
};
