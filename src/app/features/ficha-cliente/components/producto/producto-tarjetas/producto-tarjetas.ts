import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FuncionPipelineId } from '@features/ficha-cliente/interfaces/pipeline';
import { DetalleProducto } from '@features/ficha-cliente/interfaces/productos';
import { mostrarGuia } from '@features/ficha-cliente/utils/guia';
import { etiquetaRendimientos, gradienteRendimientos } from '@features/ficha-cliente/utils/composicion';

/** Tarjetas del producto: saldo principal, evolución histórica y beneficio de permanencia (+ puntos del carrusel). */
@Component({
  selector: 'nc-producto-tarjetas',
  templateUrl: './producto-tarjetas.html',
  styleUrl: './producto-tarjetas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductoTarjetas {
  readonly producto = input.required<DetalleProducto>();
  /** Función a la que llegó el asesor desde la modal de Pipeline (resalta el beneficio de permanencia). */
  readonly guia = input<FuncionPipelineId | null>(null);
  readonly irAPipeline = output<void>();

  private readonly carrusel = viewChild.required<ElementRef<HTMLElement>>('carrusel');
  private readonly beneficio = viewChild<ElementRef<HTMLElement>>('beneficio');
  /** Un punto por tarjeta (el FIC no tiene la de beneficio de permanencia; el CPA suma la de rentas pagadas). */
  protected readonly puntos = computed(() => (this.producto().beneficio || this.producto().rentas ? [0, 1, 2] : [0, 1]));
  protected readonly donaGradiente = computed(() => gradienteRendimientos(this.producto().pctRendimientos));
  protected readonly donaEtiqueta = computed(() => etiquetaRendimientos(this.producto().pctRendimientos));
  protected readonly activa = signal(0);

  constructor() {
    // Al llegar por el beneficio de permanencia lo trae a la vista (en el carrusel, a su tarjeta).
    afterRenderEffect(() => {
      if (this.guia() === 'permanencia') mostrarGuia(this.beneficio()?.nativeElement);
    });
  }

  /** Carrusel (móvil): el punto activo es la tarjeta más cercana al centro. */
  protected alDesplazar(): void {
    const cards = this.carrusel().nativeElement;
    const centro = cards.scrollLeft + cards.clientWidth / 2;
    let k = 0;
    let min = Number.POSITIVE_INFINITY;
    Array.from(cards.children).forEach((h, i) => {
      if (!(h instanceof HTMLElement)) return;
      const d = Math.abs(h.offsetLeft + h.offsetWidth / 2 - centro);
      if (d < min) {
        min = d;
        k = i;
      }
    });
    this.activa.set(k);
  }
}
