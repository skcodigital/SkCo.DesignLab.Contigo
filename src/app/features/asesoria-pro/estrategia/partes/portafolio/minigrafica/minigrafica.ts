import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { PuntoUnidad } from '../../../logica/estrategia/desempeno';
import {
  ALTO_MINIGRAFICA,
  ANCHO_MINIGRAFICA,
  minigrafica,
} from '../../../logica/estrategia/minigrafica';

/**
 * Minigráfica del valor de unidad de un portafolio en el periodo (Minigrafica de WN): solo la forma, sin ejes. Verde si
 * terminó arriba de donde empezó; rojo si terminó abajo. Con menos de dos puntos, «—».
 */
@Component({
  selector: 'nc-es-minigrafica',
  template: `
    @if (g(); as g) {
      <svg
        role="img"
        [attr.aria-label]="etiqueta()"
        [attr.width]="ancho()"
        [attr.height]="alto()"
        [attr.viewBox]="g.viewBox"
      >
        <polyline
          [attr.points]="g.puntos"
          fill="none"
          [attr.stroke]="g.color"
          stroke-width="1.5"
          stroke-linejoin="round"
          stroke-linecap="round"
        />
      </svg>
    } @else {
      <span class="es-mini-nd">—</span>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
    svg {
      display: inline-block;
      flex: none;
      overflow: visible;
    }
    .es-mini-nd {
      display: inline-block;
      color: var(--muted-foreground);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Minigrafica {
  readonly serie = input.required<readonly PuntoUnidad[]>();
  readonly ancho = input(ANCHO_MINIGRAFICA);
  readonly alto = input(ALTO_MINIGRAFICA);
  /** Lo que dice la gráfica, para lectores de pantalla */
  readonly etiqueta = input.required<string>();

  protected readonly g = computed(() => minigrafica(this.serie(), this.ancho(), this.alto()));
}
