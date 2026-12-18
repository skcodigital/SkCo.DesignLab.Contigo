import { Injectable, signal } from '@angular/core';

/** Quién usa la pestaña de la ficha: el asesor (aprueba) o la operativa de la agencia (llena y asigna) */
export type RolRp = 'asesor' | 'operativa';

/**
 * Solo laboratorio: permite ver la pestaña «Recomendación Prof.» de la ficha como la operativa sin crear otra
 * ficha. En producción el rol vendría de la sesión.
 */
@Injectable({ providedIn: 'root' })
export class RolRpStore {
  private readonly _rol = signal<RolRp>('asesor');
  readonly rol = this._rol.asReadonly();

  cambiar(rol: RolRp): void {
    this._rol.set(rol);
  }
}
