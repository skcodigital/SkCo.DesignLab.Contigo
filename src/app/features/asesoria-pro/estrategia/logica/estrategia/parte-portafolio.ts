// Lógica de la parte «Portafolio» del journey de estrategia (PartePortafolio de Wealth Navigator), solo con los contratos
// marcados en la parte Cliente: en qué está invertido (la misma vista de Contratos de Monitor, por clase de activo,
// calidad, Colombia o exterior y moneda), las concentraciones, cómo le fue en el periodo que elija el asesor (como en
// Monitor) con sus aportes y retiros, y el mercado que lo toca. Sin la plantilla.
import type { PosicionCliente } from '../../interfaces/estrategia';
import { fmtP0 } from '../portafolios/analisis-ficha';
import { colorContrato } from '../portafolios/colores';
import type { ContratoInvertido } from '../portafolios/en-que-esta-invertido';
import { UMBRALES_CLAVES } from './claves';
import type { Concentracion } from './concentracion';
import { contratosParaComposicion } from './posiciones';

export const CONSULTANDO_PORTAFOLIOS = 'Consultando sus portafolios en Contigo…';

/** Por qué no se puede ver la parte todavía; null si sí */
export function avisoPortafolio(
  contratos: readonly string[],
  posiciones: readonly PosicionCliente[],
): { titulo: string; texto: string } | null {
  if (!contratos.length)
    return {
      titulo: 'No hay contratos marcados',
      texto: 'Marca en la parte Cliente los contratos sobre los que va la conversación.',
    };
  if (!posiciones.length)
    return {
      titulo: 'Sin portafolios con saldo',
      texto:
        'Contigo no entregó portafolios con saldo en los contratos marcados en los últimos 12 meses.',
    };
  return null;
}

/** Los contratos para «En qué está invertido», cada uno con su color */
export const contratosInvertidos = (posiciones: readonly PosicionCliente[]): ContratoInvertido[] =>
  contratosParaComposicion(posiciones).map((x, i) => ({ ...x, color: colorContrato(i) }));

/** Todos los portafolios de los contratos, para el orden de colores de «Por portafolio» */
export const todosLosPortafolios = (contratos: readonly ContratoInvertido[]) =>
  contratos.flatMap((x) => x.portafolios.map((p) => p.id));

export const TITULO_CONCENTRACIONES = 'Concentraciones';
export const AYUDA_CONCENTRACIONES =
  'Cuánto pesa lo más grande. El emisor suma las principales inversiones de cada ficha: es «al menos» ese peso.';
export const SIN_CONCENTRACION = 'sin saldo para calcularla.';
export const FUENTE_CONCENTRACIONES =
  'Contigo (saldos) y fichas técnicas e informes guardados (emisores)';
export const PREFIJO_FUENTE_CONCENTRACIONES = 'saldos al';

/** Una fila de «Concentraciones»; `alerta`: la cifra pasa el umbral de las claves (se resalta) */
export interface FilaConcentracion {
  etiqueta: string;
  valor: string;
  alerta: boolean;
}

/** Las filas de «Concentraciones»; vacío sin saldo (SIN_CONCENTRACION) */
export function filasConcentracion(c: Concentracion): FilaConcentracion[] {
  if (!c.mayor) return [];
  const filas: FilaConcentracion[] = [
    {
      etiqueta: `Portafolio más grande: ${c.mayor.nombre}`,
      valor: fmtP0(c.mayor.pct * 100),
      alerta: c.mayor.pct * 100 >= UMBRALES_CLAVES.portafolioMayor,
    },
  ];
  if (c.tresMayores !== null)
    filas.push({
      etiqueta: 'Los tres más grandes',
      valor: fmtP0(c.tresMayores * 100),
      alerta: false,
    });
  filas.push(
    {
      etiqueta: `Emisor que más pesa${c.emisor ? `: ${c.emisor.emisor}` : ''}`,
      valor: c.emisor ? `al menos ${fmtP0(c.emisor.pct * 100)}` : '—',
      alerta: false,
    },
    { etiqueta: 'Número de portafolios', valor: String(c.portafolios), alerta: false },
  );
  return filas;
}

export const TITULO_MERCADO_PORTAFOLIO = 'El mercado que lo toca';
export const AYUDA_MERCADO_PORTAFOLIO =
  'Indicadores relacionados con la exposición de los contratos marcados (desde el 5 % de una clase de activo o moneda), con su variación a 1, 3, 6 y 12 meses. Todos los indicadores están en «Ver detalle», pestaña Mercado.';
