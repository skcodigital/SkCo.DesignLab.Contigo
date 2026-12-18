import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { DetallesMf } from '@features/ficha-cliente/interfaces/productos';

/**
 * Pestaña Detalles de Multifund «Skandia Capital + Seguros», copiada de Contigo: «Más detalles del contrato» y
 * «Coberturas del seguro» en un solo recuadro gris, con los campos en dos columnas y, debajo, los
 * beneficiarios de la póliza de vida en tarjetas (solo Skandia Capital + Seguros). Un campo sin valor muestra
 * «No disponible» con el ícono de información. Todos los campos son de solo lectura.
 */
@Component({
  selector: 'nc-producto-detalles-mf',
  imports: [NgTemplateOutlet],
  templateUrl: './producto-detalles-mf.html',
  styleUrl: './producto-detalles-mf.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductoDetallesMf {
  readonly detalles = input.required<DetallesMf>();
}
