// Los contratos sobre los que va la conversación, para todas las partes del journey (1 de diciembre de 2026): lo que
// el asesor marcó en «Lo que tiene en Skandia» (parte Cliente) o, mientras no marque nada, los de la misión (si no trae
// ninguno que se pueda marcar, todos los voluntarios). Las partes se leen entre sí sin depender del orden. Es la parte de
// cálculo de useSeleccionContratos de Wealth Navigator como función pura.
import type { ContratoContigo } from '../../interfaces/contigo';
import type { Seccion } from '../../interfaces/seccion';
import { seleccionInicial, seleccionValida } from './contratos';

export interface SeleccionContratos {
  /** null mientras llegan los contratos */
  contratos: string[] | null;
  /** Sin marcar todavía: es la selección inicial */
  inicial: boolean;
}

/**
 * `contratos`: la lista de contratos de Contigo (null si no llegó); `marcados`: los que el asesor marcó en la parte
 * Cliente (ValorCliente.contratos; undefined si todavía no marca); `contratosMision`: los de la misión.
 */
export function seleccionContratosDe(
  contratos: Seccion<ContratoContigo[]> | null,
  marcados: readonly string[] | undefined,
  contratosMision: readonly string[],
  preferido?: string | null,
): SeleccionContratos {
  const lista = contratos?.estado === 'ok' ? contratos.datos : null;
  if (!lista) return { contratos: null, inicial: !marcados };
  if (marcados) return { contratos: seleccionValida(marcados, lista), inicial: false };
  return { contratos: seleccionInicial(contratosMision, lista, preferido), inicial: true };
}
