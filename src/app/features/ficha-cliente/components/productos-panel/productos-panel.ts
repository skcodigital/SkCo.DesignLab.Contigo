import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { ProductoFila } from '@features/ficha-cliente/components/producto-fila/producto-fila';
import { CategoriaProductos, TipoProducto } from '@features/ficha-cliente/interfaces/productos';

/**
 * Contenido de la pestaña Productos: "Ir a Pipeline", categorías en acordeón con sus contratos, Monitor Contigo y,
 * en móvil, el aviso legal. Se pinta dentro del `section.panel` de la página.
 */
@Component({
  selector: 'nc-productos-panel',
  imports: [ProductoFila, RouterLink],
  templateUrl: './productos-panel.html',
  styleUrl: './productos-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductosPanel {
  readonly categorias = input.required<readonly CategoriaProductos[]>();
  readonly oculto = input(false);
  readonly abrirProducto = output<TipoProducto>();
  /** «Ir a Pipeline»: la página abre la modal del apagado. */
  readonly irAPipeline = output<void>();
  /** «Monitor Contigo» abre el Monitor del cliente dentro de la ficha. */
  protected readonly rutaMonitor = `/${RUTAS.ficha}/${RUTAS.monitor}`;
}
