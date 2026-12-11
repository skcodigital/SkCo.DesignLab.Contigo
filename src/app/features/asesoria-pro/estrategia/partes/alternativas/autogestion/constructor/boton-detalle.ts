import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TEXTOS_CONSTRUCTOR } from '../../../../logica/estrategia/autogestion';

/**
 * El nombre de un portafolio que abre su detalle (BotonDetalle de Autogestion en Wealth Navigator): se lee como nombre,
 * con un subrayado punteado y una flecha que avisan que se puede abrir
 */
@Component({
  selector: 'nc-es-boton-detalle',
  template: `
    <button
      type="button"
      [attr.title]="etiqueta()"
      [attr.aria-label]="etiqueta()"
      (click)="abrir.emit()"
    >
      <span>{{ nombre() }}</span>
      <!-- ChevronRight (lucide) -->
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
      min-width: 0;
      max-width: 100%;
    }
    button {
      display: inline-flex;
      min-width: 0;
      align-items: center;
      gap: 2px;
      padding: 0;
      border: 0;
      border-radius: 4px;
      background: transparent;
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      text-align: left;
      color: var(--foreground);
      cursor: pointer;
    }
    button:hover {
      color: var(--primary);
    }
    button:focus-visible {
      outline: none;
      box-shadow: 0 0 0 2px var(--ring, #00c73d);
    }
    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      text-decoration: underline dotted var(--border);
      text-underline-offset: 4px;
    }
    button:hover span {
      text-decoration-color: var(--primary);
    }
    svg {
      flex: none;
      width: 14px;
      height: 14px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      color: var(--muted-foreground);
    }
    button:hover svg {
      color: var(--primary);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BotonDetalle {
  readonly nombre = input.required<string>();
  readonly abrir = output<void>();

  protected readonly etiqueta = computed(() => TEXTOS_CONSTRUCTOR.verDetalle(this.nombre()));
}
