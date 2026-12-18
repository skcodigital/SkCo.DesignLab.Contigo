import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { posicionEnBarra, tramosBarra } from '../../logica/portafolios/termometro-volatilidad';

/**
 * La barra del termómetro de volatilidad de Monitor (BarraVolatilidad de TermometroVolatilidad en Wealth Navigator):
 * las tres bandas por perfil, de la más tranquila a la más movida en un solo tono, y la marca de la volatilidad.
 * `escala`: hasta dónde llega la barra; `etiquetas`: los nombres de las bandas debajo (solo en la primera fila).
 */
@Component({
  selector: 'nc-es-barra-volatilidad',
  template: `
    <div class="es-bv-barra" aria-hidden="true">
      @for (t of tramos(); track t.perfil) {
        <span
          class="es-bv-tramo"
          [style.left]="t.left"
          [style.width]="t.width"
          [style.background]="t.fondo"
        ></span>
      }
      <span class="es-bv-marca" [style.left]="marca()"></span>
    </div>
    @if (etiquetas()) {
      <div class="es-bv-etq" aria-hidden="true">
        @for (t of tramos(); track t.perfil) {
          <span [style.left]="t.left" [style.width]="t.width">{{ t.etiqueta }}</span>
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      flex: 1 1 0%;
      min-width: 0;
    }
    .es-bv-barra {
      position: relative;
      height: 12px;
      overflow: hidden;
      border-radius: 9999px;
    }
    .es-bv-tramo {
      position: absolute;
      top: 0;
      bottom: 0;
    }
    .es-bv-marca {
      position: absolute;
      top: -2px;
      bottom: -2px;
      width: 4px;
      border-radius: 9999px;
      background: var(--foreground);
      box-shadow: 0 0 0 2px var(--card);
      transform: translateX(-50%);
    }
    .es-bv-etq {
      position: relative;
      height: 14px;
      margin-top: 4px;
      font-size: 10px;
      line-height: 14px;
      color: var(--muted-foreground);
    }
    .es-bv-etq span {
      position: absolute;
      overflow: hidden;
      padding-left: 4px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarraVolatilidad {
  /** Volatilidad anual (0,05 = 5 %) */
  readonly valor = input.required<number>();
  readonly escala = input.required<number>();
  readonly etiquetas = input(false);

  protected readonly tramos = computed(() =>
    tramosBarra(this.escala()).map((t) => ({
      ...t,
      fondo: `color-mix(in srgb, var(--info) ${Math.round(t.opacidad * 100)}%, transparent)`,
    })),
  );
  protected readonly marca = computed(() => posicionEnBarra(this.valor(), this.escala()));
}
