import { TEXTOS_ASISTENTE } from '../constants/textos-asistente';
import { FONDOS_FIC, FONDOS_FVP } from '../data/fondos';
import type { PerfilRiesgo } from '../data/inversion';
import type { AlcanceVinculacion, FilaFondoRp } from '../interfaces/recomendacion';
import { llaveFondo } from './fondos';
import type { LineaProducto } from './fondos';

/** Un producto efectivamente seleccionado en la distribución */
export interface ItemSeleccionado {
  clasificacion: string;
  nombre: string;
  porcentaje: number | null;
  linea: LineaProducto;
}

/** Lo que el paso de distribución tiene marcado (los porcentajes y casillas por llave de fondo) */
export interface SeleccionDistribucion {
  fvp: Record<string, string>;
  fic: Record<string, boolean>;
  otros: readonly FilaFondoRp[];
  otrosFic: readonly FilaFondoRp[];
  alcance: AlcanceVinculacion;
}

/** Con alcance «solo Fiduciaria» no cuenta nada del FVP (ni sus «Otros») */
export const fvpEnAlcance = (
  alcance: AlcanceVinculacion,
  fvp: Record<string, string>,
): Record<string, string> => (alcance === 'fic' ? {} : fvp);

export const otrosEnAlcance = (
  alcance: AlcanceVinculacion,
  otros: readonly FilaFondoRp[],
): readonly FilaFondoRp[] => (alcance === 'fic' ? [] : otros);

/** Con alcance «solo FVP» no cuenta nada de Fiduciaria */
export const ficEnAlcance = (
  alcance: AlcanceVinculacion,
  fic: Record<string, boolean>,
): Record<string, boolean> => (alcance === 'fvp' ? {} : fic);

export const otrosFicEnAlcance = (
  alcance: AlcanceVinculacion,
  otros: readonly FilaFondoRp[],
): readonly FilaFondoRp[] => (alcance === 'fvp' ? [] : otros);

/** Los productos seleccionados, de los que se derivan la clasificación y los requisitos */
export function seleccionados(s: SeleccionDistribucion, esPJ: boolean): ItemSeleccionado[] {
  const fvp = fvpEnAlcance(s.alcance, s.fvp);
  const fic = ficEnAlcance(s.alcance, s.fic);
  const items: ItemSeleccionado[] = [];

  FONDOS_FVP.forEach((f) => {
    const v = parseFloat(fvp[llaveFondo(f)]);
    if (v > 0) items.push({ clasificacion: f[0], nombre: f[1], porcentaje: v, linea: 'FVP' });
  });
  FONDOS_FIC.forEach((f) => {
    if (fic[llaveFondo(f)])
      items.push({ clasificacion: f[0], nombre: f[1], porcentaje: null, linea: 'Fiduciaria' });
  });
  otrosEnAlcance(s.alcance, s.otros).forEach((o) => {
    if (!o.fundName) return;
    const clasificacion = o.classification || 'Por clasificar';
    if (esPJ) {
      items.push({ clasificacion, nombre: o.fundName, porcentaje: null, linea: 'Otro' });
    } else {
      const p = parseFloat(o.percentage);
      if (p > 0) items.push({ clasificacion, nombre: o.fundName, porcentaje: p, linea: 'Otro' });
    }
  });
  otrosFicEnAlcance(s.alcance, s.otrosFic).forEach((o) => {
    if (!o.fundName) return;
    items.push({
      clasificacion: o.classification || 'Por clasificar',
      nombre: o.fundName,
      porcentaje: null,
      linea: 'Fiduciaria',
    });
  });
  return items;
}

/** Suma de la distribución porcentual (portafolios del FVP + «Otros» con porcentaje), a dos decimales */
export function sumaDistribucion(
  fvp: Record<string, string>,
  otros: readonly FilaFondoRp[],
): number {
  let total = 0;
  Object.values(fvp).forEach((v) => (total += parseFloat(v) || 0));
  otros.forEach((o) => (total += parseFloat(o.percentage) || 0));
  return Math.round(total * 100) / 100;
}

/** Hay algo con porcentaje (los productos de Fiduciaria no participan del porcentaje) */
export const hayPool = (fvp: Record<string, string>, otros: readonly FilaFondoRp[]): boolean =>
  Object.values(fvp).some((v) => parseFloat(v) > 0) ||
  otros.some((o) => !!o.fundName && parseFloat(o.percentage) > 0);

/** Clasificación resultante: la más exigente de lo seleccionado */
export function clasificacionDerivada(items: readonly ItemSeleccionado[]): string {
  if (!items.length) return '';
  if (items.some((x) => x.clasificacion === 'Complejo')) return 'Complejo';
  if (items.some((x) => x.clasificacion === 'Por clasificar')) return 'Por clasificar';
  if (items.some((x) => x.clasificacion === 'Simple')) return 'Simple';
  return 'Simple masivo';
}

export const hayComplejos = (clasificacion: string): boolean => clasificacion === 'Complejo';

/** Señales de desajuste entre el producto complejo y el perfil o la capacidad declarada */
export function desajustes(
  perfil: PerfilRiesgo | null,
  integral: Record<string, string>,
): string[] {
  const t = TEXTOS_ASISTENTE.desajustes;
  const out: string[] = [];
  if (perfil === 'Prudente') out.push(t.prudente);
  if (integral['perdidas'] === 'No puede asumir pérdidas') out.push(t.sinPerdidas);
  if (
    integral['perdidas'] === 'Solo puede asumir pérdidas limitadas' &&
    integral['portafolio'] === 'Más del 50% del patrimonio'
  ) {
    out.push(t.concentracion);
  }
  if (
    integral['situacion'] ===
    'Compromete recursos necesarios para obligaciones corrientes (menos de 2 años)'
  ) {
    out.push(t.obligaciones);
  }
  if (integral['adecuacion'] === 'No es adecuada') out.push(t.noAdecuada);
  return out;
}
