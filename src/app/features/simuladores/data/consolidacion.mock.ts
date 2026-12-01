// Datos de ejemplo del simulador de consolidación de deuda (los mismos que trae staging de Contigo).
import { Deuda } from '../utils/consolidacion';

export const DEUDAS_INICIALES: readonly Deuda[] = [
  { id: 1, nombre: 'Bancolombia', monto: 15_000_000, tasa: 14, plazo: 12 },
  { id: 2, nombre: 'Davivienda', monto: 20_000_000, tasa: 16, plazo: 60 },
  { id: 3, nombre: 'Tarjeta de crédito', monto: 100_000_000, tasa: 28, plazo: 12 },
  { id: 4, nombre: 'Crédito de consumo', monto: 80_000_000, tasa: 26, plazo: 36 },
];

/** Tasa E.A. de Crédito Impulso: vacía, el asesor la consulta en skandia.co y la escribe. */
export const TASA_SKANDIA = 0;


/** Condiciones de uso: se muestran al entrar y al final de la página. */
export const CONDICIONES: readonly string[] = [
  'La herramienta tiene como único objetivo ilustrar, de manera comparativa, las condiciones financieras de las deudas actuales del usuario frente a la alternativa de consolidarlas en un crédito único con Skandia Créditos.',
  'Esta herramienta no determina con exactitud tasas, cuotas ni intereses, y no reemplaza la simulación oficial que realizan los sistemas de Skandia al momento de solicitar el crédito.',
  'Los resultados presentados son solo ilustrativos: no constituyen asesoría financiera personalizada, ni recomendación de endeudamiento, inversión o decisión contractual. Se recomienda consultar con un asesor financiero antes de decidir.',
  'Skandia no asume responsabilidad alguna por decisiones tomadas con base en los resultados de esta herramienta, ni por errores de digitación o supuestos que no se ajusten a la realidad de cada usuario.',
];
