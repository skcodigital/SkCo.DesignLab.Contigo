import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ARIA_MOVIMIENTOS,
  AVISO_SALE_DE_CERRADO,
  cambioMovimiento,
  detalleMovimiento,
  notaMovimientos,
  resumenMovimientos,
} from '../../../logica/estrategia/comparacion';
import type { Movimientos } from '../../../logica/estrategia/movimientos';
import { fmtPesosCorto } from '../../../logica/portafolios/formato';
import { Icono } from '../../../../components/icono/icono';
import { resaltar } from '../resaltar';

/**
 * Qué saldría y qué entraría de cada portafolio con el saldo de hoy (QueSaleQueEntra de Wealth Navigator); nunca en
 * rojo o verde: mover no es ganar ni perder. Si saldría plata de un portafolio cerrado (`cerrado`), su fila lo avisa.
 */
@Component({
  selector: 'nc-es-que-sale-que-entra',
  imports: [Icono],
  template: `
    <p class="qs-res" [class.qs-res--nada]="!hayCambios()">
      @for (t of resumen(); track $index) {
        @if (t.resaltado) {
          <b>{{ t.texto }}</b>
        } @else {
          <span>{{ t.texto }}</span>
        }
      }
    </p>
    <ul class="qs-lista" [attr.aria-label]="aria">
      @for (f of filas(); track f.id) {
        <li>
          <span class="qs-tx">
            <span class="qs-n" [title]="f.nombre">{{ f.nombre }}</span>
            <span class="qs-d">{{ f.detalle }}</span>
            @if (f.saleDeCerrado) {
              <span class="qs-cerrado"
                ><svg ncIcono="candado" [tam]="14" [grosor]="2"></svg>{{ avisoCerrado }}</span
              >
            }
          </span>
          <span class="qs-c">
            @switch (f.cambio.direccion) {
              @case ('sale') {
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m7 7 10 10" />
                  <path d="M17 7v10H7" />
                </svg>
                <span>{{ f.cambio.texto }}</span>
              }
              @case ('entra') {
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 7h10v10" />
                  <path d="M7 17 17 7" />
                </svg>
                <span>{{ f.cambio.texto }}</span>
              }
              @default {
                <span class="qs-igual">{{ f.cambio.texto }}</span>
              }
            }
          </span>
        </li>
      }
    </ul>
    <p class="qs-nota">{{ nota() }}</p>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }
    p {
      margin: 0;
    }
    .qs-res {
      font-size: 14px;
      line-height: 20px;
      color: var(--foreground);
    }
    .qs-res--nada {
      color: var(--muted-foreground);
    }
    .qs-res b {
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }
    .qs-lista {
      margin: 0;
      padding: 0;
      list-style: none;
      border: 1px solid var(--border);
      border-radius: 16px;
    }
    .qs-lista li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 4px 12px;
      padding: 8px 12px;
      font-size: 14px;
      line-height: 20px;
    }
    .qs-lista li + li {
      border-top: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
    }
    .qs-tx {
      flex: 1 1 160px;
      min-width: 0;
    }
    .qs-n {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--foreground);
    }
    .qs-d {
      display: block;
      font-size: 12px;
      line-height: 16px;
      font-variant-numeric: tabular-nums;
      color: var(--muted-foreground);
    }
    .qs-c {
      display: inline-flex;
      flex-shrink: 0;
      align-items: center;
      gap: 4px;
      margin-left: auto;
      text-align: right;
      font-variant-numeric: tabular-nums;
      color: var(--foreground);
    }
    .qs-c svg {
      width: 16px;
      height: 16px;
      fill: none;
      stroke: var(--muted-foreground);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .qs-cerrado {
      display: flex;
      align-items: center;
      gap: 4px;
      margin-top: 2px;
      font-size: 12px;
      line-height: 16px;
      color: var(--sk-color-warning);
    }
    .qs-cerrado svg {
      flex: none;
    }
    .qs-igual {
      font-size: 12px;
      line-height: 16px;
      color: var(--muted-foreground);
    }
    .qs-nota {
      font-size: 11px;
      line-height: 1.5;
      color: var(--muted-foreground);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QueSaleQueEntra {
  readonly m = input.required<Movimientos>();
  readonly nombres = input.required<(id: string) => string>();
  readonly saldoAl = input<string | null>(null);
  /** Portafolios cerrados (esCerrado): si de uno saldría plata, su fila lo avisa */
  readonly cerrado = input<(id: string) => boolean>(() => false);

  protected readonly aria = ARIA_MOVIMIENTOS;
  protected readonly avisoCerrado = AVISO_SALE_DE_CERRADO;
  protected readonly hayCambios = computed(() => this.m().filas.some((f) => f.cambio !== 0));
  /** El resumen con los dos montos en negrilla */
  protected readonly resumen = computed(() => {
    const m = this.m();
    return this.hayCambios()
      ? resaltar(resumenMovimientos(m), [fmtPesosCorto(m.sale), fmtPesosCorto(m.entra)])
      : resaltar(resumenMovimientos(m), []);
  });
  protected readonly filas = computed(() =>
    this.m().filas.map((f) => {
      const cambio = cambioMovimiento(f);
      return {
        id: f.id,
        nombre: this.nombres()(f.id),
        detalle: detalleMovimiento(f),
        cambio,
        saleDeCerrado: cambio.direccion === 'sale' && this.cerrado()(f.id),
      };
    }),
  );
  protected readonly nota = computed(() => notaMovimientos(this.saldoAl()));
}
