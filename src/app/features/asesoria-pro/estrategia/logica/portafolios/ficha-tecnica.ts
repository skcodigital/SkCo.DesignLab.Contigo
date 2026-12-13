/**
 * Lo que la revisión de estrategia usa de la lectura de la ficha técnica: los periodos, si salió del informe mensual,
 * la comparación de textos y la suma de una tabla. Los tipos están en interfaces/ficha-tecnica.ts.
 *
 * Port parcial de Wealth Navigator: el lector de PDF (leerFicha y lo que usa) no se porta; en el DesignLab las fichas
 * llegan ya leídas.
 */
import type { FichaTecnica, PeriodoFicha } from '../../interfaces/ficha-tecnica';

export const PERIODOS_FICHA: { id: PeriodoFicha; etiqueta: string }[] = [
  { id: 'mes', etiqueta: 'Mes' },
  { id: 'trimestre', etiqueta: 'Trimestre' },
  { id: '6m', etiqueta: '6 meses' },
  { id: '1a', etiqueta: '1 año' },
  { id: '2a', etiqueta: '2 años' },
  { id: '5a', etiqueta: '5 años' },
  { id: 'ytd', etiqueta: 'Año corrido' },
  { id: 'inicio', etiqueta: 'Desde el inicio' },
];

/** Si la lectura salió del informe mensual */
export const esInforme = (f: Pick<FichaTecnica, 'tipoDocumento'>) =>
  f.tipoDocumento === 'informe_mensual';

/** Sin tildes, en minúsculas y con los espacios juntos: para comparar encabezados y etiquetas */
export const normal = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Suma de una tabla de participaciones, sin los «< 0.01%» */
export const suma = (xs: { pct: number; menor?: true }[]) =>
  xs.reduce((t, x) => t + (x.menor ? 0 : x.pct), 0);
