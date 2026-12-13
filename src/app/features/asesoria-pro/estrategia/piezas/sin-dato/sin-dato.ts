import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Dato no disponible, en una línea: qué falta y qué no respondió (nunca se completa con un supuesto) */
@Component({
  selector: 'nc-es-sin-dato',
  template: `<p class="es-sin-dato">No disponible · {{ texto() }}</p>`,
  styleUrl: './sin-dato.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SinDato {
  readonly texto = input.required<string>();
}
