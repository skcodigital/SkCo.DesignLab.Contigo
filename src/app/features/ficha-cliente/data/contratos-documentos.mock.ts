import { CATEGORIAS_PRODUCTOS } from '@features/ficha-cliente/data/productos.mock';

/** Contrato del cliente que se elige en las modales de Documentos (carta 4x1000, certificados). */
export interface ContratoDocumento {
  /** Número sin «#». */
  readonly numero: string;
  /** Nombre personalizado del plan (como en la pestaña Productos); sin él se muestra solo el número. */
  readonly nombre?: string;
  /** Para lectores de pantalla: «-ED Nombre, contrato #…». */
  readonly etiqueta: string;
  // Mismos datos que la fila de la pestaña Productos
  readonly edicion?: string;
  readonly emoji?: string;
  readonly contrato: string;
  readonly tag?: string;
  readonly fondo: string;
  readonly saldo: string;
}

/** Contratos de Ahorro Voluntario e Inversión de la ficha y uno sin nombre personalizado (ficticio). */
export const CONTRATOS_DOCUMENTOS: readonly ContratoDocumento[] = [
  ...CATEGORIAS_PRODUCTOS.flatMap((cat) => cat.productos).map((p) => ({
    numero: p.contrato.replace('#', ''),
    nombre: p.nombre,
    etiqueta: `${p.edicion ? p.edicion + ' ' : ''}${p.nombre}, contrato ${p.contrato}, saldo total ${p.saldoTotal}`,
    edicion: p.edicion,
    emoji: p.emoji,
    contrato: p.contrato,
    tag: p.tag,
    fondo: p.fondo,
    saldo: p.saldoTotal,
  })),
  {
    numero: '301000061174',
    etiqueta: 'Contrato #301000061174, saldo total $3.250.000',
    contrato: '#301000061174',
    fondo: 'Fondo De Inversión Colectiva Skandia Efectivo',
    saldo: '$3.250.000',
  },
];

/** Titular de la ficha de ejemplo (ficticio). */
export const TITULAR_DOCUMENTOS = 'Óscar Camilo Hernández Ramírez';
export const DOCUMENTO_TITULAR = '111111111';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** «14 de diciembre de 2026». */
export const fechaLarga = (d: Date): string => `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
/** «December 14, 2026». */
export const fechaLargaEn = (d: Date): string => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
