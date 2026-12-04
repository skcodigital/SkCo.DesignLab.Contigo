import { Injectable, signal } from '@angular/core';
import { FuncionPipelineId } from '../interfaces/pipeline';
import { TipoProducto } from '../interfaces/productos';

/** Función de Pipeline que el asesor eligió en la modal y el contrato donde se abre. */
export interface DestinoPipeline {
  readonly funcion: FuncionPipelineId;
  readonly tipo: TipoProducto;
}

/**
 * Modal del apagado de Pipeline: si está abierta, desde dónde se abrió (el contrato o, con `null`, la ficha del
 * cliente) y la función que el asesor eligió, que recibe la ficha del producto. Se provee en el layout de la ficha,
 * que pinta la modal. Cero I/O.
 */
@Injectable()
export class ApagadoPipelineStore {
  private readonly _abierta = signal(false);
  private readonly _origen = signal<TipoProducto | null>(null);
  private readonly _destino = signal<DestinoPipeline | null>(null);

  readonly abierta = this._abierta.asReadonly();
  readonly origen = this._origen.asReadonly();
  readonly destino = this._destino.asReadonly();

  abrir(origen: TipoProducto | null): void {
    this._origen.set(origen);
    this._abierta.set(true);
  }

  cerrar(): void {
    this._abierta.set(false);
  }

  /** El asesor eligió una función: se cierra la modal y queda pendiente hasta que el contrato la abra. */
  elegir(destino: DestinoPipeline): void {
    this._abierta.set(false);
    this._destino.set(destino);
  }

  /** El contrato ya abrió la función. */
  recibir(): void {
    this._destino.set(null);
  }
}
