import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icono } from '../../../components/icono/icono';
import { TEXTOS_SIMULACION } from '../../../constants/textos';
import { AportePorCumplir } from '../../../interfaces/simulacion';
import { lineaPorCumplir } from '../../../utils/simulacion';

/**
 * Aviso «Aportes que cumplen pronto»: los aportes que toca el retiro y cumplen el beneficio tributario o la permanencia
 * en 6 meses o menos, con una línea por aporte. Va en la caja del retiro de Opciones y en el panel (Cálculo).
 */
@Component({
  selector: 'nc-aportes-pronto',
  imports: [Icono],
  template: `
    @if (lineas().length) {
      <div class="jw-pronto" role="note">
        <p class="jw-pronto-t"><svg ncIcono="alerta"></svg>{{ titulo }}</p>
        <ul>
          @for (l of lineas(); track $index) {
            <li>{{ l }}</li>
          }
        </ul>
      </div>
    }
  `,
  styleUrl: './aportes-pronto.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.vacia]': '!lineas().length' },
})
export class AportesPronto {
  readonly lista = input.required<readonly AportePorCumplir[]>();

  protected readonly titulo = TEXTOS_SIMULACION.pronto;
  protected readonly lineas = computed(() => this.lista().map(lineaPorCumplir));
}
