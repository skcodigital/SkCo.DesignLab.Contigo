import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { fmtFecha } from '../../logica/portafolios/formato';

/** «Fuente: … · corte 31 oct 2026»: de dónde sale cada dato y su fecha */
@Component({
  selector: 'nc-es-fuente',
  template: `<p class="es-fuente">Fuente: {{ texto() }}{{ cola() }}</p>`,
  styleUrl: './fuente.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Fuente {
  readonly texto = input.required<string>();
  readonly fecha = input<string | null>(null);
  readonly prefijo = input('corte');

  protected readonly cola = computed(() => {
    const f = this.fecha();
    if (!f) return '';
    return ` · ${this.prefijo()} ${/^\d{4}-\d{2}-\d{2}$/.test(f) ? fmtFecha(f) : f}`;
  });
}
