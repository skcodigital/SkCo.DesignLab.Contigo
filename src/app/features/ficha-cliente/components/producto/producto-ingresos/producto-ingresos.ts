import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { IngresoCpa } from '@features/ficha-cliente/interfaces/productos';

/** Correo para pedir pagos de más de 3 años atrás. */
const CORREO_NEGOCIOS = 'negociosfiduciarios@skandia.com.co';

/**
 * Pestaña «Tus ingresos» del FIC Inmobiliario Cerrado (Figma Portal Clientes 2.0): pagos trimestrales de rentas de
 * los últimos 3 años (máximo 12) y el correo para pedir los anteriores, que se copia con un clic.
 */
@Component({
  selector: 'nc-producto-ingresos',
  templateUrl: './producto-ingresos.html',
  styleUrl: './producto-ingresos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductoIngresos {
  readonly ingresos = input.required<readonly IngresoCpa[]>();

  protected readonly correo = CORREO_NEGOCIOS;
  /** «Correo copiado» se muestra unos segundos tras copiarlo. */
  protected readonly copiado = signal(false);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected async copiarCorreo(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.correo);
    } catch {
      return;
    }
    this.copiado.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copiado.set(false), 2500);
  }
}
