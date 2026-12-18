import { Injectable, signal } from '@angular/core';
import type { Tratamiento } from '../utils/correo-cliente';

/** Dónde se recuerda la elección del asesor (la última que usó, para los dos journeys) */
export const CLAVE_TRATO_CORREO = 'nc.planeacion.correoTrato';

function leer(): Tratamiento {
  try {
    return localStorage.getItem(CLAVE_TRATO_CORREO) === 'tu' ? 'tu' : 'usted';
  } catch {
    return 'usted';
  }
}

/** De usted o de tú en el correo al cliente: lo elige el asesor en el Cierre; usted por defecto */
@Injectable({ providedIn: 'root' })
export class TratoCorreoStore {
  private readonly _trato = signal<Tratamiento>(leer());
  readonly trato = this._trato.asReadonly();

  elegir(t: Tratamiento): void {
    this._trato.set(t);
    try {
      localStorage.setItem(CLAVE_TRATO_CORREO, t);
    } catch {
      /* sin almacenamiento: dura lo que dure la página */
    }
  }
}
