import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/** Pie del asistente: barra de progreso por pasos («N de M») y los botones de navegación y guardado */
@Component({
  selector: 'nc-rp-pie',
  templateUrl: './pie.html',
  styleUrl: './pie.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpPie {
  /** Pasos visibles (5, o 4 en Fast Track) */
  readonly total = input.required<number>();
  /** Posición (desde 1) del paso actual */
  readonly posicion = input.required<number>();
  readonly esPrimero = input.required<boolean>();
  readonly esUltimo = input.required<boolean>();
  /** El paso actual no tiene pendientes */
  readonly pasoCompleto = input.required<boolean>();
  /** Ningún paso tiene pendientes */
  readonly todoCompleto = input.required<boolean>();
  /** Abierto con «Ver»: sin botones de guardar */
  readonly soloVer = input(false);
  /** Revisión de una recomendación pendiente de aprobación: muestra «Aprobar recomendación» al final */
  readonly aprobable = input(false);
  /** Rol operativa: «Enviar a aprobación» en vez de «Guardar y finalizar» */
  readonly operativa = input(false);

  readonly atras = output<void>();
  readonly continuar = output<void>();
  readonly guardar = output<void>();
  readonly finalizar = output<void>();
  readonly aprobar = output<void>();

  protected readonly segmentos = computed(() => Array.from({ length: this.total() }, (_, i) => i));
}
