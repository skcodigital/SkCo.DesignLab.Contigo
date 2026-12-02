import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icono } from '../../../components/icono/icono';
import { FuenteCifras } from '../../../interfaces/simulacion';
import { lineaFuente } from '../../../utils/simulacion';

/**
 * Línea de la fuente debajo de las cifras de un retiro: «Simulando con Skandia…», la simulación con su fecha efectiva
 * (con check) o el estimado si no respondió. Sin línea si no aplica. La línea es una región `aria-live`: al llegar la
 * simulación se anuncia el cambio.
 */
@Component({
  selector: 'nc-linea-fuente',
  imports: [Icono],
  template: `
    @if (linea(); as l) {
      <p class="jw-fuente" [class.ok]="ok()" aria-live="polite">
        @if (ok()) {
          <svg ncIcono="check"></svg>
        }
        <span>{{ l }}</span>
      </p>
    }
  `,
  styleUrl: './linea-fuente.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.vacia]': '!linea()' },
})
export class LineaFuente {
  readonly fuente = input.required<FuenteCifras>();

  protected readonly linea = computed(() => lineaFuente(this.fuente()));
  protected readonly ok = computed(() => this.fuente().tipo === 'skandia');
}
