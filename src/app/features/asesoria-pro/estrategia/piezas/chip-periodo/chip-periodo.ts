import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  fechasChip,
  prefijoChip,
  TEXTO_OTRA_VENTANA,
  tipoChip,
} from '../../logica/portafolios/chip-periodo';
import { Ventana } from '../../logica/portafolios/ventana';

/**
 * La ventana de tiempo de una cifra, junto a ella (ChipPeriodo de Monitor en Wealth Navigator). El periodo elegido va
 * neutro; otra ventana (la de Contigo, hacia atrás desde el último dato…) va en azul, con borde punteado y otro ícono,
 * para que el asesor no tenga que adivinar de qué fechas sale cada número.
 */
@Component({
  selector: 'nc-es-chip-periodo',
  template: `
    @if (v().otra) {
      <!-- History (lucide) -->
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
        <path d="M12 7v5l4 2" />
      </svg>
      <span class="sr">{{ otraVentana }}</span>
    } @else {
      <!-- CalendarRange (lucide) -->
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect width="18" height="18" x="3" y="4" rx="2" />
        <path d="M16 2v4M3 10h18M8 2v4M17 14h-6M13 18H7M7 14h.01M17 18h.01" />
      </svg>
    }
    @if (prefijo(); as p) {
      <span class="nw">{{ p }}</span>{{ ' ' }}
    }
    <span class="nw tx">{{ v().texto }}</span>
    @if (fechas(); as f) {
      {{ ' ' }}<span class="nw">{{ f }}</span>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      max-width: 100%;
      flex-wrap: wrap;
      align-items: center;
      column-gap: 4px;
      padding: 2px 8px;
      border: 1px solid var(--border);
      border-radius: 9999px;
      background: var(--card);
      font-size: 11px;
      line-height: 16px;
      color: var(--muted-foreground);
    }
    :host(.otra) {
      border-style: dashed;
      border-color: color-mix(in oklab, var(--info) 60%, transparent);
      color: var(--info);
    }
    svg {
      flex: none;
      width: 12px;
      height: 12px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .nw {
      white-space: nowrap;
    }
    .tx {
      font-weight: 500;
    }
    :host(:not(.otra)) .tx {
      color: var(--foreground);
    }
    .sr {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.title]': 'v().ayuda',
    '[attr.data-ventana]': 'tipo()',
    '[class.otra]': 'v().otra',
  },
})
export class ChipPeriodo {
  readonly v = input.required<Ventana>();
  /** A qué cifras aplica, cuando no son todas las que están al lado: «TIR», «Ganancia y TIR» */
  readonly que = input<string>();

  protected readonly otraVentana = TEXTO_OTRA_VENTANA;
  protected readonly tipo = computed(() => tipoChip(this.v()));
  protected readonly prefijo = computed(() => prefijoChip(this.que()));
  protected readonly fechas = computed(() => fechasChip(this.v()));
}
