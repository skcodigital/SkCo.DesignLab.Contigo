import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { BarraReparto } from '../../../piezas/barra-reparto/barra-reparto';
import { DonaComposicion } from '../../../piezas/dona-composicion/dona-composicion';
import { SIN_SALDO_COLUMNA, textoNegativas } from '../../../logica/estrategia/comparacion';
import type { Reparto } from '../../../logica/estrategia/reparto';
import {
  etiquetaBarraMoneda,
  etiquetaBarraZona,
} from '../../../logica/estrategia/resultado-propuesta';
import type { ComposicionCliente } from '../../../logica/portafolios/composicion-cliente';

/** Lo que va bajo la torta: la composición por Colombia o exterior y por moneda */
export interface PieColumna {
  zona: Reparto;
  moneda: Reparto;
}

/** Una columna de la composición comparada (Columna de Comparacion en Wealth Navigator): título, torta y lo que no se reparte */
@Component({
  selector: 'nc-es-columna-composicion',
  imports: [DonaComposicion, BarraReparto],
  template: `
    <p class="col-t">{{ titulo() }}</p>
    @if (c().total > 0) {
      <nc-es-dona-composicion
        [c]="c()"
        [activa]="activa()"
        [conPesos]="conPesos()"
        (activar)="activa.set($event)"
      />
    } @else {
      <p class="col-vacia">{{ sinSaldo }}</p>
    }
    @if (negativas(); as n) {
      <p class="col-neg">{{ n }}</p>
    }
    @if (pie(); as p) {
      <div class="col-pie">
        <nc-es-barra-reparto [reparto]="p.zona" dimension="zona" [etiqueta]="etiquetaZona()" />
        <nc-es-barra-reparto
          [reparto]="p.moneda"
          dimension="moneda"
          [etiqueta]="etiquetaMoneda()"
        />
      </div>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
      padding: 12px;
      border: 1px solid var(--border);
      border-radius: 20px;
    }
    p {
      margin: 0;
    }
    .col-t {
      font-size: 12px;
      font-weight: 600;
      line-height: 16px;
      color: var(--foreground);
    }
    .col-vacia {
      font-size: 14px;
      line-height: 20px;
      color: var(--muted-foreground);
    }
    .col-neg {
      font-size: 11px;
      line-height: 1.5;
      color: var(--muted-foreground);
    }
    .col-pie {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-top: 8px;
      border-top: 1px solid var(--border);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColumnaComposicion {
  readonly titulo = input.required<string>();
  readonly c = input.required<ComposicionCliente>();
  readonly conPesos = input(true);
  readonly pie = input<PieColumna | null>(null);

  protected readonly activa = signal<string | null>(null);
  protected readonly sinSaldo = SIN_SALDO_COLUMNA;
  protected readonly negativas = computed(() => textoNegativas(this.c()));
  protected readonly etiquetaZona = computed(() => etiquetaBarraZona(this.titulo()));
  protected readonly etiquetaMoneda = computed(() => etiquetaBarraMoneda(this.titulo()));
}
