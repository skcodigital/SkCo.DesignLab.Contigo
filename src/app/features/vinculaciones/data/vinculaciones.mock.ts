// Vinculaciones digitales (menú Afiliaciones → Vinculaciones Digitales), con tarjetas de foto vertical
// como «¿Qué plan se adapta a ti?» de skandia.co (arco verde y texto sobre la foto).
// Las líneas, productos y textos son los del menú actual de Contigo. Las fotos son de marca Skandia (skandia.co y piezas de campaña).

export type LineaVinculacion = 'voluntario' | 'seguros' | 'obligatoria' | 'fiduciaria';
export type FiltroVinculacion = 'todo' | LineaVinculacion;
/** Dónde va el arco grueso de marca en la tarjeta: cada producto lo lleva en un sitio distinto. */
export type ArcoVinculacion = 'arriba-izq' | 'arriba-der' | 'izq' | 'der';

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
  /** Foto (.webp de skandia.co) en `public/assets/vinculaciones/`. */
  readonly foto: string;
  /** Encuadre de la foto en la tarjeta vertical (`object-position`): dónde está el sujeto. */
  readonly enfoque: string;
  readonly arco: ArcoVinculacion;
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
    foto: 'assets/vinculaciones/fondo-voluntario.webp',
    enfoque: '50% 0%',
    arco: 'izq',
    acciones: [{ texto: 'Iniciar vinculación', tipo: 'primaria' }],
  },
  {
    id: 'crea-patrimonio',
    linea: 'seguros',
    titulo: 'Skandia CREA Patrimonio',
    descripcion: 'Para disfrutar de un buen presente, protege tu futuro. Cuida tus metas y las de tu familia, mientras ahorras.',
    foto: 'assets/vinculaciones/seguros.webp',
    enfoque: '0% 38%',
    arco: 'der',
    acciones: [
      { texto: 'Nueva cotización', tipo: 'primaria' },
      { texto: 'Autogestión', tipo: 'secundaria' },
    ],
  },
  {
    id: 'pension-obligatoria',
    linea: 'obligatoria',
    titulo: 'Pensión Obligatoria y Cesantías',
    descripcion: 'Vincula o traslada las pensiones de tus clientes a Skandia.',
    foto: 'assets/vinculaciones/pension-obligatoria.webp',
    enfoque: '45% 30%',
    arco: 'arriba-der',
    acciones: [{ texto: 'Iniciar vinculación', tipo: 'primaria' }],
  },
  {
    id: 'fiduciaria',
    linea: 'fiduciaria',
    titulo: 'Skandia Fiduciaria S.A.',
    descripcion: 'Descubre todos nuestros productos y servicios diseñados para gestionar, proteger y hacer crecer tu patrimonio.',
    foto: 'assets/vinculaciones/fiduciaria.webp',
    enfoque: '50% 29%',
    arco: 'arriba-izq',
    acciones: [{ texto: 'Explorar soluciones', tipo: 'primaria' }],
  },
];
