import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RetencionesCpa } from '@features/ficha-cliente/interfaces/productos';

/**
 * Pestaña Retenciones del FIC Inmobiliario Cerrado (Figma «Retenciones causadas»): retención por tarifa sobre los
 * rendimientos, total y la nota de NCRGO. Resaltado verde al pasar el mouse por una fila.
 */
@Component({
  selector: 'nc-producto-retenciones-cpa',
  templateUrl: './producto-retenciones-cpa.html',
  styleUrl: './producto-retenciones-cpa.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductoRetencionesCpa {
  readonly retenciones = input.required<RetencionesCpa>();
}
