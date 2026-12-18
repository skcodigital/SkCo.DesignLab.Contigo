import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { FuncionPipelineId } from '@features/ficha-cliente/interfaces/pipeline';
import { DetalleProducto } from '@features/ficha-cliente/interfaces/productos';
import { mostrarGuia } from '@features/ficha-cliente/utils/guia';
import { etiquetaRendimientos, gradienteRendimientos } from '@features/ficha-cliente/utils/composicion';

/** Móvil: contrato como en Portal Clientes (identidad arriba, una tarjeta principal, beneficio compacto). */
@Component({
  selector: 'nc-producto-movil',
  templateUrl: './producto-movil.html',
  styleUrl: './producto-movil.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductoMovil {
  readonly producto = input.required<DetalleProducto>();
  /** Función a la que llegó el asesor desde la modal de Pipeline (abre y resalta el beneficio de permanencia). */
  readonly guia = input<FuncionPipelineId | null>(null);
  readonly irAPipeline = output<void>();

  private readonly beneficio = viewChild<ElementRef<HTMLDetailsElement>>('beneficio');
  /** El acordeón del beneficio: lo abre el asesor o la llegada desde Pipeline, y sigue abierto después del resaltado. */
  protected readonly beneficioAbierto = linkedSignal<FuncionPipelineId | null, boolean>({
    source: this.guia,
    computation: (guia, previo) => guia === 'permanencia' || (previo?.value ?? false),
  });

  protected readonly nombre = computed(() => {
    const p = this.producto();
    return p.emoji ? `${p.nombre} ${p.emoji}` : p.nombre;
  });
  protected readonly donaGradiente = computed(() => gradienteRendimientos(this.producto().pctRendimientos));
  protected readonly donaEtiqueta = computed(() => etiquetaRendimientos(this.producto().pctRendimientos));

  constructor() {
    afterRenderEffect(() => {
      if (this.guia() === 'permanencia') mostrarGuia(this.beneficio()?.nativeElement);
    });
  }
}
