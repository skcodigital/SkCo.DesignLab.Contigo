import { Injectable, signal } from '@angular/core';

/** Pestañas del panel de detalle: en esta versión del journey solo Portafolio aporta una (Mercado) */
export type PestanaEstrategia = 'mercado';

/**
 * Estado de UI del journey abierto: el panel de detalle (abierto y su pestaña). Se provee en `nc-estrategia`: muere al
 * cerrar el journey; la pestaña se recuerda mientras está abierto, como en el laboratorio de Lovable.
 */
@Injectable()
export class EstrategiaUiStore {
  private readonly _detalle = signal(false);
  readonly detalle = this._detalle.asReadonly();
  private readonly _pestana = signal<PestanaEstrategia>('mercado');
  readonly pestana = this._pestana.asReadonly();

  abrirDetalle(pestana?: PestanaEstrategia): void {
    if (pestana) this._pestana.set(pestana);
    this._detalle.set(true);
  }

  cerrarDetalle(): void {
    this._detalle.set(false);
  }

  elegirPestana(p: PestanaEstrategia): void {
    this._pestana.set(p);
  }
}
