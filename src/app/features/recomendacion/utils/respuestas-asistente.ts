import { TIPO_DOC_OPCION } from '../data/documentos';
import { FONDOS_FIC, FONDOS_FVP } from '../data/fondos';
import type {
  AlcanceVinculacion,
  DistribucionRp,
  FilaFondoRp,
  IdentificacionRp,
} from '../interfaces/recomendacion';
import { nombreDeLlave } from './fondos';

export const filaVacia = (): FilaFondoRp => ({ fundName: '', percentage: '', classification: '' });

/** Identificación de un asistente nuevo (calidad y modalidad son fijas, como en producción) */
export const IDENTIFICACION_VACIA: IdentificacionRp = {
  advisorName: '',
  advisorDocNumber: '',
  advisorQuality: 'Financial Planner',
  advisorLinkType: '',
  advisorAmvCertification: '',
  advisoryCondition: 'No Independiente',
  clientDocType: '',
  clientDocNumber: '',
  clientFirstName: '',
  clientLastName: '',
  city: '',
  fillDate: '',
  fpEmail: '',
  clientEmail: '',
};

/** La fecha de diligenciamiento es siempre la fecha local de hoy (yyyy-mm-dd) */
export function hoyIso(hoy = new Date()): string {
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

/** Fecha de diligenciamiento en español («1 de diciembre de 2026»); producción hoy la muestra en inglés */
export function fechaLarga(iso: string): string {
  const [anio, mes, dia] = iso.split('-').map(Number);
  if (!anio || !mes || !dia) return '';
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'long' }).format(
    new Date(anio, mes - 1, dia),
  );
}

/**
 * Tipo de documento como lo entrega Contigo → opción del select: el código de una letra («C» → «C.C.») o, si no hay
 * equivalencia, el valor tal cual (puede venir ya como la opción, como en la ficha del laboratorio).
 */
export const opcionTipoDocumento = (valor: string): string => TIPO_DOC_OPCION[valor] ?? valor;

/** Portafolios del FVP para guardar: solo los que tienen porcentaje, con su nombre */
export const listaFvp = (fvp: Record<string, string>): DistribucionRp['fvpSelection'] =>
  Object.entries(fvp)
    .filter(([, valor]) => parseFloat(valor) > 0)
    .map(([id, value]) => ({ id, name: nombreDeLlave(FONDOS_FVP, id), value }));

/** Productos de Fiduciaria para guardar: solo los marcados, con su nombre */
export const listaFic = (fic: Record<string, boolean>): DistribucionRp['ficSelection'] =>
  Object.entries(fic)
    .filter(([, marcado]) => marcado)
    .map(([id]) => ({ id, name: nombreDeLlave(FONDOS_FIC, id), value: true }));

/** Para precargar: de la lista guardada al registro llave → porcentaje */
export const registroFvp = (
  lista: DistribucionRp['fvpSelection'] | undefined,
): Record<string, string> =>
  Object.fromEntries((lista ?? []).filter((x) => x.id).map((x) => [x.id, String(x.value)]));

/** Para precargar: de la lista guardada al registro llave → marcado */
export const registroFic = (
  lista: DistribucionRp['ficSelection'] | undefined,
): Record<string, boolean> =>
  Object.fromEntries((lista ?? []).filter((x) => x.id && x.value).map((x) => [x.id, true]));

/** Lo que el paso de distribución deja guardado */
export interface EstadoDistribucion {
  fvp: Record<string, string>;
  fic: Record<string, boolean>;
  otros: readonly FilaFondoRp[];
  alcance: AlcanceVinculacion;
  otrosFic: readonly FilaFondoRp[];
  nombresEspecificos: Record<string, string>;
  analisisIntegral: Record<string, string>;
  justificacion: string;
  requisitos: Record<string, boolean>;
}

export const armarDistribucion = (d: EstadoDistribucion): DistribucionRp => ({
  fvpSelection: listaFvp(d.fvp),
  ficSelection: listaFic(d.fic),
  otherProducts: [...d.otros],
  linkageScope: d.alcance,
  otherFicProducts: [...d.otrosFic],
  specificNames: { ...d.nombresEspecificos },
  integralAnalysis: { ...d.analisisIntegral },
  integralJustification: d.justificacion,
  requirementChecks: { ...d.requisitos },
});
