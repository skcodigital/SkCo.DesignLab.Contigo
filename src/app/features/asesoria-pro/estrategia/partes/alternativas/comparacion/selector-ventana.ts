import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ARIA_SELECTOR_VENTANA, VENTANAS_HISTORICO } from '../../../logica/estrategia/comparacion';
import type { VentanaHistorico } from '../../../logica/estrategia/historico';

/**
 * El periodo de la simulación (1, 3 o 5 años), compartido por la volatilidad, las métricas y la gráfica (SelectorVentana
 * de Wealth Navigator).
 */
@Component({
  selector: 'nc-es-selector-ventana',
  template: `
    @for (v of ventanas; track v.id) {
      <button
        type="button"
        role="radio"
        [attr.aria-checked]="ventana() === v.id"
        [class.on]="ventana() === v.id"
        (click)="cambiar.emit(v.id)"
      >
        {{ v.etiqueta }}
      </button>
    }
  `,
  host: { role: 'radiogroup', '[attr.aria-label]': 'aria' },
  styles: `
    :host {
      display: flex;
      padding: 4px;
      border: 1px solid var(--border);
      border-radius: 9999px;
    }
    button {
      padding: 4px 12px;
      border: 0;
      border-radius: 9999px;
      background: none;
      font: inherit;
      font-size: 12px;
      font-weight: 500;
      line-height: 16px;
      color: var(--muted-foreground);
      cursor: pointer;
    }
    button:hover {
      color: var(--foreground);
    }
    button.on {
      background: var(--primary);
      color: var(--primary-foreground);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectorVentana {
  readonly ventana = input.required<VentanaHistorico>();
  /** onVentana de WN */
  readonly cambiar = output<VentanaHistorico>();

  protected readonly ventanas = VENTANAS_HISTORICO;
  protected readonly aria = ARIA_SELECTOR_VENTANA;
}
