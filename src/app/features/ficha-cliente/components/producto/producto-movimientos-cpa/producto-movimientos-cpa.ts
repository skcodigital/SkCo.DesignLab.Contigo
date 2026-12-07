import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MovimientoCpa, TipoMovimientoCpa } from '@features/ficha-cliente/interfaces/productos';

/** Nombre de cada tipo de movimiento del CPA. */
const NOMBRE_TIPO: Readonly<Record<TipoMovimientoCpa, string>> = {
  rentas: 'Pago de rentas',
  compra: 'Compra de participación',
  venta: 'Venta de participación',
  egreso: 'Egreso sin centavos',
};

/**
 * Sección Movimientos del FIC Inmobiliario Cerrado (Figma «MOV Todos»): tabla con detalle (ojo), tipo, fecha efectiva,
 * valor neto y valor bruto; resaltado verde al pasar el mouse por una fila y paginación debajo.
 */
@Component({
  selector: 'nc-producto-movimientos-cpa',
  templateUrl: './producto-movimientos-cpa.html',
  styleUrl: './producto-movimientos-cpa.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductoMovimientosCpa {
  readonly movimientos = input.required<readonly MovimientoCpa[]>();

  protected readonly nombreTipo = NOMBRE_TIPO;
  /** Páginas de la paginación (prototipo: la 1 es la actual). */
  protected readonly paginas = ['1', '2', '…', '6'];
}
