// Lógica de las piezas comunes del journey «Revisión de estrategia de inversión» (Piezas de Wealth Navigator): la
// fuente y la fecha de cada dato, la barra de una composición, el dato no disponible y la lectura de los valores de
// otra parte. Sin la plantilla.
import { fmtP0 } from '../portafolios/analisis-ficha';
import { FONDO_SIN_FICHA, fondoRayas } from '../portafolios/colores';
import { categoriasDe, type DimensionComposicion } from '../portafolios/composicion-cliente';
import { fmtFecha } from '../portafolios/formato';
import type { Reparto } from './reparto';

/** «Fuente: … · corte 31 oct 2026» (una fecha yyyy-mm-dd se escribe; otro texto va tal cual) */
export const textoFuente = (texto: string, fecha?: string | null, prefijo = 'corte') =>
  `Fuente: ${texto}${fecha ? ` · ${prefijo} ${/^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fmtFecha(fecha) : fecha}` : ''}`;

/** Dato no disponible, en una línea: qué falta y qué no respondió */
export const textoSinDato = (texto: string) => `No disponible · ${texto}`;

/** El tono de una etiqueta pequeña (dato, interpretación, referencia…) */
export type TonoEtiqueta = 'neutro' | 'marca' | 'aviso';

/** Fondo CSS de una categoría: rayas de dos colores o su color */
export const fondoCategoria = (c: {
  color: string;
  rayas?: readonly [string, string] | undefined;
}) => (c.rayas ? fondoRayas(c.rayas) : c.color);

export interface TramoReparto {
  id: string;
  nombre: string;
  pct: number;
  fondo: string;
  /** «Deuda pública: 29 %» */
  titulo: string;
  /** El porcentaje de la leyenda: «29 %» */
  pctTexto: string;
}

/**
 * Barra apilada de una composición (por clase, calidad, zona o moneda), con la parte «sin el dato» rayada en gris al
 * final y la leyenda con los porcentajes. Lo de menos de medio punto no se muestra.
 */
export function barraReparto(
  reparto: Reparto,
  dimension: DimensionComposicion,
  etiqueta: string,
): { etiqueta: string; partes: TramoReparto[]; sinDato: TramoReparto | null } {
  const partes = categoriasDe(dimension)
    .map((c) => ({ ...c, pct: reparto.partes[c.id] ?? 0 }))
    .filter((c) => c.pct >= 0.5);
  const sinDato = reparto.sinDato >= 0.5 ? reparto.sinDato : 0;
  const lectura = [
    ...partes.map((p) => `${p.nombre} ${fmtP0(p.pct)}`),
    ...(sinDato ? [`sin el dato ${fmtP0(sinDato)}`] : []),
  ].join(', ');
  return {
    etiqueta: `${etiqueta}: ${lectura}`,
    partes: partes.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      pct: p.pct,
      fondo: fondoCategoria(p),
      titulo: `${p.nombre}: ${fmtP0(p.pct)}`,
      pctTexto: fmtP0(p.pct),
    })),
    sinDato:
      sinDato > 0
        ? {
            id: 'sin-dato',
            nombre: 'Sin el dato',
            pct: sinDato,
            fondo: FONDO_SIN_FICHA,
            titulo: `Sin el dato: ${fmtP0(sinDato)}`,
            pctTexto: fmtP0(sinDato),
          }
        : null,
  };
}
