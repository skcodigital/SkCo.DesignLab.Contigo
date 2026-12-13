import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { PerfilEstrategia } from '../../../interfaces/estrategia';
import {
  ETIQUETA_RECOMENDACION,
  ultimaRecomendacion,
} from '../../../logica/estrategia/parte-cliente';
import { Etiqueta } from '../../../piezas/etiqueta/etiqueta';

/** La última Recomendación Profesional en una línea; las demás, a un clic (UltimaRecomendacion de Wealth Navigator) */
@Component({
  selector: 'nc-es-ultima-recomendacion',
  imports: [Etiqueta],
  template: `
    @if (linea(); as l) {
      <div class="ur">
        <div class="ur-fila">
          <nc-es-etiqueta [tono]="l.conUltima ? 'marca' : 'neutro'">{{ etiqueta }}</nc-es-etiqueta>
          @if (l.conUltima) {
            <span class="ur-texto"
              >{{ l.texto }}<span class="ur-detalle">{{ l.detalle }}</span></span
            >
          } @else {
            <span class="ur-falta" [class.ur-falta--error]="conError()">{{ l.texto }}</span>
          }
        </div>
        @if (l.verDemas; as ver) {
          <details class="ur-demas">
            <summary class="ur-ver">
              {{ ver }}
              <svg
                class="ur-chev"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <ul class="ur-lista">
              @for (r of l.demas; track r.id) {
                <li>
                  <span class="ur-folio">{{ r.texto }}</span>
                  <span class="ur-estado">{{ r.estado }}</span>
                </li>
              }
            </ul>
          </details>
        }
      </div>
    } @else {
      <p class="ur-sin">{{ vista().texto }}</p>
    }
  `,
  styles: `
    :host {
      display: block;
      font-family: var(--sk-font-body);
    }
    .ur-sin {
      margin: 0;
      padding: 0 4px;
      font-size: 12px;
      line-height: 16px;
      color: var(--muted-foreground);
    }
    .ur {
      padding: 8px 12px;
      border: 1px solid var(--border);
      border-radius: 20px;
      font-size: 14px;
      line-height: 20px;
    }
    .ur-fila {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .ur-texto {
      color: var(--foreground);
    }
    .ur-detalle,
    .ur-falta {
      color: var(--muted-foreground);
    }
    .ur-falta--error {
      font-size: 12px;
      line-height: 16px;
    }
    .ur-demas {
      margin-top: 4px;
    }
    .ur-ver {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      list-style: none;
      font-size: 12px;
      font-weight: 500;
      line-height: 16px;
      color: var(--primary);
      cursor: pointer;
    }
    .ur-ver::-webkit-details-marker {
      display: none;
    }
    .ur-ver:focus-visible {
      outline: 2px solid var(--ring, #00c73d);
      outline-offset: 2px;
    }
    .ur-chev {
      width: 14px;
      height: 14px;
      transition: transform 0.15s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .ur-demas[open] .ur-chev {
      transform: rotate(180deg);
    }
    .ur-lista {
      margin: 4px 0 0;
      padding: 0;
      list-style: none;
      font-size: 12px;
      line-height: 16px;
    }
    .ur-lista li {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 4px 0;
    }
    .ur-lista li + li {
      border-top: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
    }
    .ur-folio {
      color: var(--muted-foreground);
    }
    .ur-estado {
      color: var(--foreground);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UltimaRecomendacion {
  /** El perfil del cliente con sus Recomendaciones Profesionales; null si no llegó */
  readonly perfil = input<PerfilEstrategia | null>(null);

  protected readonly etiqueta = ETIQUETA_RECOMENDACION;
  protected readonly vista = computed(() => ultimaRecomendacion(this.perfil()));
  protected readonly linea = computed(() => {
    const v = this.vista();
    return v.tipo === 'linea' ? v : null;
  });
  /** La última no llegó: el texto va más pequeño, como un dato no disponible */
  protected readonly conError = computed(() => this.perfil()?.ultima.estado === 'error');
}
