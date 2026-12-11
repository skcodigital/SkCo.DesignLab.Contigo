/**
 * Lógica del chip de la ventana de tiempo de una cifra (ChipPeriodo en Wealth Navigator). El periodo elegido en los
 * filtros va neutro; otra ventana (la de Contigo, desde la apertura, hacia atrás desde el último dato, los últimos 12
 * meses) va en azul, con borde punteado y otro ícono, para que el asesor no tenga que adivinar de qué fechas sale cada
 * número.
 */
import type { Ventana } from './ventana';

/** El tipo de chip (atributo data-ventana): la del periodo elegido u otra */
export const tipoChip = (v: Ventana): 'otra' | 'periodo' => (v.otra ? 'otra' : 'periodo');

/** Lo que lee el lector de pantalla antes de otra ventana */
export const TEXTO_OTRA_VENTANA = 'Otra ventana: ';

/** «TIR ·» antes del nombre, cuando la ventana no aplica a todas las cifras de al lado */
export const prefijoChip = (que: string | undefined) => (que ? `${que} ·` : null);

/** «· 30 nov 2025 – 29 nov 2026» después del nombre; null sin fechas */
export const fechasChip = (v: Ventana) => (v.fechas ? `· ${v.fechas}` : null);
