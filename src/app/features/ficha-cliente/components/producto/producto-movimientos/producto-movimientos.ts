import { afterRenderEffect, ChangeDetectionStrategy, Component, ElementRef, input, viewChildren } from '@angular/core';
import { FuncionPipelineId } from '@features/ficha-cliente/interfaces/pipeline';
import { Movimiento } from '@features/ficha-cliente/interfaces/productos';
import { mostrarGuia } from '@features/ficha-cliente/utils/guia';
import { esAporte } from '@features/ficha-cliente/utils/pipeline';

/** Sección Movimientos del FIC: tabla con tipo, fecha y valores bruto / neto. */
@Component({
  selector: 'nc-producto-movimientos',
  templateUrl: './producto-movimientos.html',
  styleUrl: './producto-movimientos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductoMovimientos {
  readonly movimientos = input.required<readonly Movimiento[]>();
  /** Función a la que llegó el asesor desde la modal de Pipeline: con «Detalle de aportes» resalta el ojo de cada aporte. */
  readonly guia = input<FuncionPipelineId | null>(null);

  protected readonly esAporte = esAporte;
  private readonly detalles = viewChildren<ElementRef<HTMLButtonElement>>('detalle');

  constructor() {
    // El foco queda en el detalle del primer aporte, listo para abrirlo con el teclado.
    afterRenderEffect(() => {
      if (this.guia() !== 'aportes') return;
      const i = this.movimientos().findIndex((m) => esAporte(m.tipo));
      mostrarGuia(this.detalles()[i]?.nativeElement, true);
    });
  }
}
