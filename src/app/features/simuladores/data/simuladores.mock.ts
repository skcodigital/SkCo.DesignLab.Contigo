// Catálogo de simuladores (menú Comercial → Simuladores), según el diseño de Figma «Portal Contigo».

export type CategoriaSimulador = 'comisiones' | 'creditos' | 'planeacion' | 'otros';
export type FiltroSimulador = 'todo' | CategoriaSimulador;

export interface Simulador {
  readonly id: string;
  readonly titulo: string;
  readonly descripcion: string;
  readonly categoria: CategoriaSimulador;
  /** Ilustración en `public/assets/simuladores/` (una o dos capas superpuestas). */
  readonly ilustracion: string;
  readonly ilustracionFrente?: string;
  readonly nuevo?: boolean;
  /** Ruta del simulador cuando ya existe en el laboratorio. */
  readonly ruta?: string;
}

export const FILTROS: readonly (readonly [FiltroSimulador, string])[] = [
  ['todo', 'Todo'],
  ['comisiones', 'Comisiones'],
  ['creditos', 'Créditos'],
  ['planeacion', 'Planeación'],
  ['otros', 'Otros'],
];

export const SIMULADORES: readonly Simulador[] = [
  {
    id: 'comisiones',
    titulo: 'Comisiones',
    descripcion: 'Conoce cuánto puedes ganar con tus resultados de venta.',
    categoria: 'comisiones',
    ilustracion: 'assets/simuladores/comisiones.svg',
    nuevo: true,
  },
  {
    id: 'consolidacion-deuda',
    titulo: 'Consolidación de deuda',
    descripcion: 'Compara las deudas actuales de tu cliente contra un crédito único en Skandia.',
    categoria: 'creditos',
    ilustracion: 'assets/simuladores/consolidacion-deuda.svg',
    nuevo: true,
    ruta: '/simuladores/consolidacion-deuda',
  },
  {
    id: 'retiro-fvp-pac',
    titulo: 'Retiro FVP vs. consolidación PAC',
    descripcion: 'Compara cuánto le cuesta a tu cliente retirar del FVP o consolidar vía PAC frente a tomar un Crédito Impulso.',
    categoria: 'creditos',
    ilustracion: 'assets/simuladores/retiro-fvp-pac.svg',
    nuevo: true,
  },
  {
    id: 'libertad-financiera',
    titulo: 'Libertad Financiera',
    descripcion: 'Realiza proyecciones de rentabilidad basados en metas de ahorro de tu cliente.',
    categoria: 'planeacion',
    ilustracion: 'assets/simuladores/libertad-financiera.svg',
    ruta: '/simuladores/libertad-financiera',
  },
  {
    id: 'planeacion-tributaria',
    titulo: 'Planeación Tributaria',
    descripcion: 'Calcula la optimización en el impuesto de renta de tus clientes.',
    categoria: 'planeacion',
    ilustracion: 'assets/simuladores/planeacion-tributaria.svg',
  },
  {
    id: 'flujo-caja',
    titulo: 'Flujo de caja',
    descripcion: 'Simuladores relacionados con nuestros productos y proyección de inversiones.',
    categoria: 'planeacion',
    ilustracion: 'assets/simuladores/flujo-caja.svg',
  },
  {
    id: 'invest-ed',
    titulo: 'Activación Invest-ed',
    descripcion: 'Activa nuestro servicio de gestión automatizada de portafolios en contratos Multifund.',
    categoria: 'otros',
    ilustracion: 'assets/simuladores/invest-ed.svg',
  },
  {
    id: 'otros',
    titulo: 'Otros simuladores',
    descripcion: 'Simuladores relacionados con nuestros productos y proyección de inversiones.',
    categoria: 'otros',
    ilustracion: 'assets/simuladores/otros-fondo.svg',
    ilustracionFrente: 'assets/simuladores/otros.svg',
  },
];
