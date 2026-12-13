/**
 * Lógica de la barra de volatilidad de Monitor (BarraVolatilidad de TermometroVolatilidad en Wealth Navigator), que usa
 * también el journey de estrategia: las tres bandas por perfil y la marca de la volatilidad. Sin la plantilla.
 */
import { BANDAS_PERFIL, type PerfilRiesgo } from './volatilidad';

/**
 * Las bandas, de la más tranquila a la más movida: un solo tono que se oscurece. Es la opacidad del color de
 * información (bg-info/15, /30 y /45 en Wealth Navigator).
 */
export const OPACIDAD_BANDA: Record<PerfilRiesgo, number> = {
  conservador: 0.15,
  moderado: 0.3,
  agresivo: 0.45,
};

/** «conservador», «moderado», «agresivo» */
export const nombrePerfil = (p: PerfilRiesgo) =>
  BANDAS_PERFIL.find((b) => b.perfil === p)?.etiqueta.toLowerCase() ?? p;

/** Dónde cae un valor en la barra, en % de su ancho (nunca pasa del 100 %) */
export const posicionEnBarra = (v: number, escala: number) =>
  `${Math.min(100, (v / escala) * 100)}%`;

/** Un tramo de la barra: dónde empieza y cuánto mide, como valores CSS */
export interface TramoBarra {
  perfil: PerfilRiesgo;
  etiqueta: string;
  opacidad: number;
  left: string;
  width: string;
}

/** Los tramos de las tres bandas en una barra que llega hasta `escala` */
export function tramosBarra(escala: number): TramoBarra[] {
  const pos = (v: number) => posicionEnBarra(v, escala);
  return BANDAS_PERFIL.map((b) => ({
    perfil: b.perfil,
    etiqueta: b.etiqueta,
    opacidad: OPACIDAD_BANDA[b.perfil],
    left: pos(b.desde),
    width: `calc(${pos(b.hasta ?? escala)} - ${pos(b.desde)})`,
  }));
}
