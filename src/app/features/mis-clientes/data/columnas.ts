// Columnas de la tabla de «Mis clientes». «Nombre y cédula» siempre se ve (queda fija) y no está aquí.

export type IdColumna =
  | 'segmento'
  | 'celular'
  | 'correo'
  | 'nacimiento'
  | 'genero'
  | 'profesion'
  | 'ciudad'
  | 'pais'
  | 'riesgo'
  | 'pep'
  | 'beneficio'
  | 'invested'
  | 'semanas'
  | 'reforma'
  | 'saldo'
  | 'productos'
  | 'mfund'
  | 'tir'
  | 'portafolios'
  | 'retiros'
  | 'vinculacion';

export interface DefColumna {
  readonly id: IdColumna;
  readonly titulo: string;
  readonly alinear?: 'num' | 'cen';
  /** Abre un bloque de columnas relacionadas (línea divisoria a la izquierda). */
  readonly bloque?: boolean;
  /** Ayuda del título (tooltip con el ícono de información). */
  readonly ayuda?: string;
}

/** Orden por defecto: identificación · contacto · datos personales · residencia · perfil · pensión · portafolio. */
export const COLUMNAS: readonly DefColumna[] = [
  { id: 'segmento', titulo: 'Segmento' },
  { id: 'celular', titulo: 'Celular' },
  { id: 'correo', titulo: 'Correo electrónico' },
  { id: 'nacimiento', titulo: 'Fecha de nacimiento', bloque: true },
  { id: 'genero', titulo: 'Género' },
  { id: 'profesion', titulo: 'Profesión' },
  { id: 'ciudad', titulo: 'Ciudad de residencia', bloque: true },
  { id: 'pais', titulo: 'País' },
  { id: 'riesgo', titulo: 'Perfil de riesgo', bloque: true },
  { id: 'pep', titulo: 'PEP', alinear: 'cen' },
  { id: 'beneficio', titulo: 'Beneficio tributario', alinear: 'cen' },
  { id: 'invested', titulo: 'Invest-ed', alinear: 'cen' },
  { id: 'semanas', titulo: 'Semanas cotizadas', alinear: 'num', bloque: true },
  { id: 'reforma', titulo: 'Grupo reforma' },
  { id: 'vinculacion', titulo: 'Vinculado el', bloque: true },
  { id: 'saldo', titulo: 'Saldo total (AUM)', alinear: 'num' },
  { id: 'productos', titulo: 'Productos', alinear: 'cen' },
  { id: 'mfund', titulo: 'Tiene MFund', alinear: 'cen' },
  {
    id: 'tir',
    titulo: 'TIR consolidada Mfund',
    alinear: 'num',
    ayuda:
      'Tasa Interna de Retorno (TIR): Corresponde a la rentabilidad anualizada calculada con base en todos los flujos de caja (aportes, retiros y rendimientos) registrados en los productos de ahorro e inversión desde el inicio de la relación. Esta tasa permite medir el desempeño real de la inversión a lo largo del tiempo.',
  },
  { id: 'portafolios', titulo: 'Portafolios' },
  { id: 'retiros', titulo: 'Retiro en curso', alinear: 'cen' },
];

/** Columna en la configuración del asesor: en qué orden va y si se ve. */
export interface ColumnaVista {
  readonly id: IdColumna;
  readonly visible: boolean;
}

export const COLUMNAS_POR_DEFECTO: readonly ColumnaVista[] = COLUMNAS.map((c) => ({ id: c.id, visible: true }));
