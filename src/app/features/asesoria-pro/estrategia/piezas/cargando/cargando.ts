import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Lo que todavía viene de Contigo (Cargando de las piezas del journey en Wealth Navigator): «Consultando…» con su
 * animación, nunca «no disponible» (eso es para lo que no llegó).
 */
@Component({
  selector: 'nc-es-cargando',
  template: `
    <p class="es-cargando" role="status">
      <svg
        class="es-cargando-giro"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
      </svg>
      {{ texto() }}
    </p>
  `,
  styles: `
    :host {
      display: block;
    }
    .es-cargando {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      font-size: 14px;
      line-height: 20px;
      color: var(--muted-foreground);
    }
    .es-cargando-giro {
      width: 16px;
      height: 16px;
      flex-shrink: 0;
      animation: esGira 1s linear infinite;
    }
    @keyframes esGira {
      to {
        transform: rotate(360deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .es-cargando-giro {
        animation-duration: 2.4s;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cargando {
  readonly texto = input.required<string>();
}
