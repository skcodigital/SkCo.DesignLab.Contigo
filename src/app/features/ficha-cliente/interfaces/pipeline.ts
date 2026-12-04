import { PestanaProductoId } from './pestanas';
import { TipoProducto } from './productos';

/** Funciones de Pipeline que ya están en Contigo: la modal del apagado lleva a cada una. */
export type FuncionPipelineId = 'movimientos' | 'aportes' | 'saldos-fechas' | 'permanencia' | 'rentabilidades';

export interface FuncionEnContigo {
  readonly id: FuncionPipelineId;
  readonly titulo: string;
  readonly descripcion: string;
  /** Dónde está en Contigo, como en producción (se pinta como migas). */
  readonly ruta: readonly string[];
  /** Sección del contrato que abre; `null`: la parte de arriba del contrato. */
  readonly seccion: PestanaProductoId | null;
  /**
   * Contratos del DesignLab donde la función ya está construida. Si el asesor está en uno de ellos se queda ahí;
   * si no (o viene de la ficha del cliente), se abre el primero.
   */
  readonly tipos: readonly TipoProducto[];
}
