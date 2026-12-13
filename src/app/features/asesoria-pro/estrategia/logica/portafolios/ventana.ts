/**
 * De qué fechas sale cada cifra del navegador, en palabras del asesor, para el chip que va junto a ella
 * (chip-periodo.ts). Solo texto: las ventanas las calcula calculos.ts, y las fechas se escriben con formato.ts.
 *
 * Port parcial de Wealth Navigator: solo lo que usa la revisión de estrategia (rangoFechas y ventanaUltimoDato).
 */
import { fmtFecha } from './formato';

export interface Ventana {
  /** Nombre corto: «12 meses», «Contigo · 36 meses», «Desde la apertura» */
  texto: string;
  /** Las fechas: «30 nov 2025 – 29 nov 2026», «corte 31 oct 2026»; null si no aplican o no llegaron */
  fechas: string | null;
  /** No es la ventana del periodo elegido en los filtros: el chip se ve distinto */
  otra: boolean;
  /** La explicación completa, para el título del chip */
  ayuda: string;
}

/** «30 nov 2025 – 29 nov 2026»; sin inicio, «al 29 nov 2026» */
export const rangoFechas = (desde: string | null, hasta: string) =>
  desde ? `${fmtFecha(desde)} – ${fmtFecha(hasta)}` : `al ${fmtFecha(hasta)}`;

/** Las ventanas de 30, 90 y 180 días, el año corrido y un año, contadas hacia atrás desde el último dato de la serie */
export function ventanaUltimoDato(fin: string | null): Ventana {
  return {
    texto: 'Hasta el último dato',
    fechas: fin ? fmtFecha(fin) : null,
    otra: true,
    ayuda: `30, 90 y 180 días, el año corrido (YTD, desde el cierre del año anterior) y un año, contados hacia atrás desde el último dato${fin ? ` (${fmtFecha(fin)})` : ''}. No siguen el periodo elegido, salvo la columna del periodo personalizado cuando lo hay; si el periodo no alcanza una ventana, sale —.`,
  };
}
