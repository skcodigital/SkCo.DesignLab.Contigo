// Piezas de la pestaña «En qué invierte» (PiezasFicha y ClavesAportes de Monitor en Wealth Navigator): la barra apilada
// de una composición con su leyenda, la lista de una tabla de la ficha tal como viene y las claves para la conversación.
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Participacion } from '../../../interfaces/ficha-tecnica';
import {
  barraComposicion,
  pctFicha,
  type Segmento,
} from '../../../logica/portafolios/en-que-invierte';

/** Barra apilada de una composición (solo las partes positivas), 2 px entre tramos, y su leyenda con todas */
@Component({
  selector: 'nc-es-barra-composicion',
  template: `
    @if (barra(); as b) {
      <div class="bc-barra" role="img" [attr.aria-label]="b.etiqueta">
        @for (s of b.tramos; track s.id) {
          <span
            [attr.title]="s.titulo"
            [style.flex-grow]="s.pct"
            [style.background]="s.color"
          ></span>
        }
      </div>
      <ul class="bc-leyenda">
        @for (s of segmentos(); track s.id) {
          <li>
            <span class="bc-punto" [style.background]="s.color" aria-hidden="true"></span>
            {{ s.nombre }}
            <span class="bc-pct" [class.neg]="s.pct < 0">{{ pct(s) }}</span>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    :host:empty {
      display: none;
    }
    .bc-barra {
      display: flex;
      gap: 2px;
      height: 12px;
      overflow: hidden;
      border-radius: 9999px;
    }
    .bc-barra span {
      min-width: 3px;
    }
    .bc-barra span:first-child {
      border-radius: 9999px 0 0 9999px;
    }
    .bc-barra span:last-child {
      border-radius: 0 9999px 9999px 0;
    }
    .bc-barra span:only-child {
      border-radius: 9999px;
    }
    .bc-leyenda {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .bc-leyenda li {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      line-height: 16px;
      color: var(--muted-foreground);
    }
    .bc-punto {
      flex: none;
      width: 10px;
      height: 10px;
      border-radius: 9999px;
    }
    .bc-pct {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: var(--foreground);
    }
    .bc-pct.neg {
      color: var(--destructive);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarraComposicion {
  readonly segmentos = input.required<readonly Segmento[]>();
  readonly etiqueta = input.required<string>();

  protected readonly barra = computed(() => barraComposicion(this.segmentos(), this.etiqueta()));
  protected readonly pct = pctFicha;
}

/** Lista exacta de una tabla de la ficha («Calificación», «Sector económico»), como viene */
@Component({
  selector: 'nc-es-lista-ficha',
  template: `
    <ul>
      @for (f of filas(); track $index) {
        <li>
          @if (color(); as c) {
            <span class="lf-punto" [style.background]="c(f.nombre)" aria-hidden="true"></span>
          }
          <span class="lf-n" [attr.title]="f.nombre">{{ f.nombre }}</span>
          <span class="lf-pct" [class.neg]="f.pct < 0">{{ pct(f) }}</span>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: 12px;
      line-height: 16px;
    }
    li {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 0;
    }
    li + li {
      border-top: 1px solid color-mix(in oklab, var(--border) 60%, transparent);
    }
    .lf-punto {
      flex: none;
      width: 8px;
      height: 8px;
      border-radius: 9999px;
    }
    .lf-n {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--muted-foreground);
    }
    .lf-pct {
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      color: var(--foreground);
    }
    .lf-pct.neg {
      color: var(--destructive);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListaFicha {
  readonly filas = input.required<readonly Participacion[]>();
  readonly color = input<((nombre: string) => string) | null>(null);

  protected readonly pct = pctFicha;
}

/**
 * Hasta cuatro frases con lo que más sirve para conversar con el cliente, calculadas solo con lo que llegó (ClavesAportes)
 */
@Component({
  selector: 'nc-es-claves-ficha',
  template: `
    @if (claves().length) {
      <section aria-label="Claves para la conversación">
        <p class="cl-t">
          <!-- MessageCircle (lucide) -->
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"
            />
          </svg>
          Claves para la conversación
        </p>
        <ul>
          @for (c of claves(); track c) {
            <li><span aria-hidden="true"></span>{{ c }}</li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    :host:empty {
      display: none;
    }
    section {
      padding: 16px;
      border: 1px solid color-mix(in oklab, var(--primary) 40%, transparent);
      border-radius: 20px;
      background: var(--accent);
    }
    .cl-t {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin: 0;
      font-family: var(--sk-font-heading);
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      color: var(--resalte);
    }
    svg {
      width: 16px;
      height: 16px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    ul {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 8px 0 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      gap: 8px;
      font-size: 14px;
      line-height: 20px;
      color: var(--foreground);
    }
    li span {
      flex: none;
      width: 6px;
      height: 6px;
      margin-top: 8px;
      border-radius: 9999px;
      background: var(--primary);
    }
    @media (min-width: 640px) {
      section {
        padding: 20px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClavesFicha {
  readonly claves = input.required<readonly string[]>();
}
