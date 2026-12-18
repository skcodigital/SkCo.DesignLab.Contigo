import { computed, Injectable, signal } from '@angular/core';
import { DIRECTORIO, MAX_RECIENTES, RECIENTES_INICIALES, ResultadoBusqueda } from '../data/busqueda';

/**
 * Recientes del buscador del header: arrancan con Óscar y Empresa ABC y suben al principio los que el asesor
 * elige (máximo 5). Viven en la sesión de la app. Cero I/O.
 */
@Injectable({ providedIn: 'root' })
export class BusquedaStore {
  private readonly _recientes = signal<readonly string[]>(RECIENTES_INICIALES);

  readonly recientes = computed<ResultadoBusqueda[]>(() =>
    this._recientes()
      .map((id) => DIRECTORIO.find((r) => r.id === id))
      .filter((r): r is ResultadoBusqueda => !!r),
  );

  /** El elegido pasa a ser el primero de los recientes. */
  recordar(id: string): void {
    this._recientes.update((ids) => [id, ...ids.filter((x) => x !== id)].slice(0, MAX_RECIENTES));
  }
}
