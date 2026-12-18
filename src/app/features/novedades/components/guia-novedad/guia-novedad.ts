import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { TipoNovedadTag } from '@features/novedades/components/tipo-novedad/tipo-novedad';
import { TEXTOS } from '@features/novedades/constants/textos';
import { Novedad } from '@features/novedades/interfaces/novedad';
import { textoDonde } from '@features/novedades/utils/novedades';

/** Detalle de una novedad: qué cambia, dónde está y su guía de uso paso a paso. */
@Component({
  selector: 'article[nc-guia-novedad]',
  imports: [TipoNovedadTag],
  templateUrl: './guia-novedad.html',
  styleUrl: './guia-novedad.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-labelledby': 'gn-t' },
})
export class GuiaNovedad {
  readonly novedad = input.required<Novedad>();
  readonly vista = input(false);
  readonly probar = output<Novedad>();
  readonly marcarVista = output<Novedad>();
  readonly util = output<boolean>();

  /** Paso visible (0, 1, 2…); vuelve al primero al cambiar de novedad. */
  protected readonly paso = linkedSignal({ source: this.novedad, computation: () => 0 });
  protected readonly total = computed(() => this.novedad().pasos.length);
  protected readonly ultimo = computed(() => this.paso() === this.total() - 1);
  protected readonly textoPaso = computed(() => TEXTOS.paso(this.paso() + 1, this.total()));
  protected readonly donde = computed(() => textoDonde(this.novedad()));

  protected anterior(): void {
    this.paso.update((p) => Math.max(0, p - 1));
  }

  /** En el último paso, «Terminar guía» la marca como vista. */
  protected siguiente(): void {
    if (this.ultimo()) {
      this.marcarVista.emit(this.novedad());
      return;
    }
    this.paso.update((p) => p + 1);
  }
}
