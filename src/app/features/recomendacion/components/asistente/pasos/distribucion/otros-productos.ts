import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { FilaFondoRp } from '../../../../interfaces/recomendacion';
import { AsistenteStore } from '../../../../state/asistente.store';

/**
 * Productos fuera de catálogo: «Otro» (portafolio con porcentaje; en Persona Jurídica se vincula sin porcentaje) y
 * «Otro producto de Skandia Fiduciaria» (por suscripción). Ninguno aparece si el cliente aceptó la recomendación.
 */
@Component({
  selector: 'nc-rp-otros-productos',
  templateUrl: './otros-productos.html',
  styleUrl: './otros-productos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpOtrosProductos {
  protected readonly estado = inject(AsistenteStore);
  protected readonly clasificaciones = ['Simple', 'Simple masivo', 'Complejo'] as const;

  protected cambiarOtro(indice: number, cambio: Partial<FilaFondoRp>): void {
    this.estado.cambiarOtro(indice, cambio);
  }

  protected cambiarOtroFic(indice: number, cambio: Partial<FilaFondoRp>): void {
    this.estado.cambiarOtroFic(indice, cambio);
  }
}
