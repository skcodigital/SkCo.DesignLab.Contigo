import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Icono } from '../../../../../components/icono/icono';
import type { ObjetivoRevision } from '../../../../interfaces/valores';
import { TEXTOS_OBJETIVO, vistaAvance } from '../../../../logica/estrategia/objetivo-revision';

/**
 * El objetivo asociado a la revisión (Avance de ObjetivoRevision en Wealth Navigator): cuánto representa hoy el saldo de
 * los contratos marcados frente a la meta y cuánto tiempo falta. Una comparación de hoy, sin proyectar rentabilidad.
 */
@Component({
  selector: 'nc-es-avance-objetivo',
  imports: [Icono],
  template: `
    <div class="av">
      <div class="av-cab">
        <p class="av-nombre">
          <svg
            class="av-diana"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <circle cx="12" cy="12" r="6" />
            <circle cx="12" cy="12" r="2" />
          </svg>
          {{ vista().nombre }}
          @if (vista().tipo; as t) {
            <span class="av-tipo">· {{ t }}</span>
          }
        </p>
        @if (quitable()) {
          <button
            type="button"
            class="av-quitar"
            [attr.aria-label]="textos.quitar"
            (click)="quitar.emit()"
          >
            <svg ncIcono="cerrar" [tam]="16" [grosor]="2"></svg>
          </button>
        }
      </div>
      @if (vista().meta; as m) {
        <div class="av-meta">
          @if (vista().barra; as b) {
            <div class="av-barra" role="img" [attr.aria-label]="b.aria">
              <span [style.width.%]="b.ancho"></span>
            </div>
          }
          <p class="av-txt av-txt--meta">
            Hoy tiene <b>{{ m.saldo }}</b> en los contratos marcados: el <b>{{ m.pct }}</b> de la
            meta de {{ m.meta }}.{{ m.resto }}
          </p>
        </div>
      } @else {
        <p class="av-txt">{{ textos.sinMeta }}</p>
      }
      <p class="av-txt">{{ vista().plazo }}</p>
      <p class="av-nota">{{ vista().nota }}</p>
    </div>
  `,
  styles: `
    :host {
      display: block;
      font-family: var(--sk-font-body);
    }
    p {
      margin: 0;
    }
    .av {
      padding: 12px;
      border: 1px solid color-mix(in srgb, var(--primary) 40%, transparent);
      border-radius: 20px;
      background: color-mix(in srgb, var(--accent) 30%, transparent);
    }
    .av-cab {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .av-nombre {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      color: var(--foreground);
    }
    .av-diana {
      flex: none;
      width: 16px;
      height: 16px;
      color: var(--primary);
    }
    .av-tipo {
      font-size: 12px;
      font-weight: 400;
      line-height: 16px;
      color: var(--muted-foreground);
    }
    .av-quitar {
      display: inline-flex;
      padding: 4px;
      border: 0;
      border-radius: 9999px;
      background: none;
      color: var(--muted-foreground);
      cursor: pointer;
    }
    .av-quitar:hover {
      color: var(--foreground);
    }
    .av-quitar:focus-visible {
      outline: 2px solid var(--ring, #00c73d);
      outline-offset: 2px;
    }
    .av-meta {
      margin-top: 8px;
    }
    .av-barra {
      height: 8px;
      overflow: hidden;
      border-radius: 9999px;
      background: var(--muted);
    }
    .av-barra span {
      display: block;
      height: 100%;
      border-radius: 9999px;
      background: var(--primary);
    }
    .av-txt {
      margin-top: 4px;
      font-size: 12px;
      line-height: 16px;
      color: var(--muted-foreground);
    }
    .av-txt--meta {
      margin-top: 6px;
    }
    .av-txt b {
      font-weight: 600;
      color: var(--foreground);
    }
    .av-nota {
      margin-top: 4px;
      font-size: 11px;
      line-height: 16.5px;
      color: var(--muted-foreground);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvanceObjetivo {
  readonly objetivo = input.required<ObjetivoRevision>();
  /** Saldo de los contratos marcados */
  readonly saldo = input.required<number>();
  /** yyyy-mm-dd */
  readonly hoy = input.required<string>();
  /** Se puede quitar (fuera de solo lectura) */
  readonly quitable = input(true);
  readonly quitar = output<void>();

  protected readonly textos = TEXTOS_OBJETIVO;
  protected readonly vista = computed(() => vistaAvance(this.objetivo(), this.saldo(), this.hoy()));
}
