// Vinculaciones digitales (menú Afiliaciones → Vinculaciones Digitales), con el diseño de «Simuladores».
// Las líneas, productos y textos son los del menú actual de Contigo. Las fotos son de Unsplash, libres bajo la
// Unsplash License (https://unsplash.com/license): Sasun Bughdaryan (alcancía), Vitolda Klein (familia),
// Vitaly Gariev (pareja) y Amina Atar (apretón de manos).

export type LineaVinculacion = 'voluntario' | 'seguros' | 'obligatoria' | 'fiduciaria';
export type FiltroVinculacion = 'todo' | LineaVinculacion;

export interface AccionVinculacion {
  readonly texto: string;
  /** Primaria (verde) o secundaria (borde verde). */
  readonly tipo: 'primaria' | 'secundaria';
  /** Muestra el «+» delante del texto. */
  readonly mas?: boolean;
}

export interface Vinculacion {
  readonly id: string;
  readonly linea: LineaVinculacion;
  readonly titulo: string;
  readonly descripcion: string;
  /** Foto 2:1 (960×480) en `public/assets/vinculaciones/`. */
  readonly foto: string;
  readonly acciones: readonly AccionVinculacion[];
}

export const FILTROS: readonly (readonly [FiltroVinculacion, string])[] = [
  ['todo', 'Todo'],
  ['voluntario', 'Fondo Voluntario'],
  ['seguros', 'Seguros'],
  ['obligatoria', 'Pensión Obligatoria y cesantías'],
  ['fiduciaria', 'Fiduciaria'],
];

/** Nombre de la línea para la etiqueta de cada tarjeta. */
export const NOMBRE_LINEA: Readonly<Record<LineaVinculacion, string>> = {
  voluntario: 'Fondo Voluntario',
  seguros: 'Seguros',
  obligatoria: 'Pensión Obligatoria y cesantías',
  fiduciaria: 'Fiduciaria',
};

export const VINCULACIONES: readonly Vinculacion[] = [
  {
    id: 'skandia-inversiones',
    linea: 'voluntario',
    titulo: 'Skandia Inversiones',
    descripcion: 'Ayúdale a tus clientes a romper con las excusas y a potencializar su ahorro.',
    foto: 'assets/vinculaciones/fondo-voluntario.jpg',
    acciones: [{ texto: 'Iniciar vinculación', tipo: 'primaria' }],
  },
  {
    id: 'crea-patrimonio',
    linea: 'seguros',
    titulo: 'Skandia CREA Patrimonio',
    descripcion: 'Para disfrutar de un buen presente, protege tu futuro. Cuida tus metas y las de tu familia, mientras ahorras.',
    foto: 'assets/vinculaciones/seguros.jpg',
    acciones: [
      { texto: 'Nueva cotización', tipo: 'primaria', mas: true },
      { texto: 'Autogestión', tipo: 'secundaria' },
    ],
  },
  {
    id: 'pension-obligatoria',
    linea: 'obligatoria',
    titulo: 'Pensión Obligatoria y Cesantías',
    descripcion: 'Vincula o traslada las pensiones de tus clientes a Skandia.',
    foto: 'assets/vinculaciones/pension-obligatoria.jpg',
    acciones: [{ texto: 'Iniciar vinculación', tipo: 'primaria' }],
  },
  {
    id: 'fiduciaria',
    linea: 'fiduciaria',
    titulo: 'Skandia Fiduciaria S.A.',
    descripcion: 'Descubre todos nuestros productos y servicios diseñados para gestionar, proteger y hacer crecer tu patrimonio.',
    foto: 'assets/vinculaciones/fiduciaria.jpg',
    acciones: [{ texto: 'Explorar soluciones', tipo: 'primaria' }],
  },
];
