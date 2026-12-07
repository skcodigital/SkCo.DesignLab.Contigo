import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { DetallesCpa } from '@features/ficha-cliente/interfaces/productos';

/**
 * Pestaña Detalles del FIC Inmobiliario Cerrado (Figma «FIC CPA DETALLES»): «Más detalles» del contrato y, al lado,
 * los ordenantes y los terceros registrados. Todos los campos son de solo lectura.
 */
@Component({
  selector: 'nc-producto-detalles-cpa',
  templateUrl: './producto-detalles-cpa.html',
  styleUrl: './producto-detalles-cpa.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductoDetallesCpa {
  readonly detalles = input.required<DetallesCpa>();
}
