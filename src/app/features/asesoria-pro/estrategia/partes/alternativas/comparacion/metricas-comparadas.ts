import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  CAPTION_METRICAS,
  COLUMNA_DATOS_PASADOS,
  FILAS_METRICAS,
  notaMetricas,
  type LineaComparada,
} from '../../../logica/estrategia/comparacion';
import type { MetricasHistorico } from '../../../logica/estrategia/historico';

/**
 * Rentabilidad, volatilidad, máxima caída y mejor y peor año de cada distribución en el mismo periodo
 * (MetricasComparadas de Wealth Navigator).
 */
@Component({
  selector: 'nc-es-metricas-comparadas',
  template: `
    <div class="mc-tabla">
      <table>
        <caption class="sr">
          {{
            caption
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col" class="izq">{{ columnaDatos }}</th>
            @for (l of lineas(); track l.id) {
              <th scope="col">
                <span class="mc-l">
                  <i
                    [class.punteada]="l.punteada"
                    [style.background]="l.punteada ? null : l.color"
                    [style.border-color]="l.punteada ? l.color : null"
                    aria-hidden="true"
                  ></i>
                  {{ l.nombre }}
                </span>
              </th>
            }
          </tr>
        </thead>
        <tbody>
          @for (f of filas(); track f.etiqueta) {
            <tr>
              <th scope="row" class="izq" [title]="f.ayuda">{{ f.etiqueta }}</th>
              @for (v of f.valores; track $index) {
                <td>
                  {{ v.texto }}
                  @if (v.detalle) {
                    <span class="mc-det">{{ v.detalle }}</span>
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
    <p class="mc-nota">{{ nota() }}</p>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }
    .mc-tabla {
      overflow-x: auto;
      border: 1px solid var(--border);
      border-radius: 16px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      line-height: 16px;
      font-variant-numeric: tabular-nums;
    }
    thead tr {
      border-bottom: 1px solid var(--border);
      color: var(--muted-foreground);
    }
    thead th {
      padding: 8px 12px;
      font-weight: 500;
      text-align: right;
    }
    tbody tr {
      border-top: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
    }
    tbody th {
      padding: 6px 12px;
      font-weight: 400;
      color: var(--muted-foreground);
    }
    tbody td {
      padding: 6px 12px;
      text-align: right;
      font-weight: 600;
      color: var(--foreground);
    }
    th.izq,
    thead th.izq {
      text-align: left;
    }
    .mc-l {
      display: inline-flex;
      align-items: center;
      justify-content: flex-end;
      gap: 6px;
    }
    .mc-l i {
      flex: none;
      width: 12px;
      height: 2px;
    }
    .mc-l i.punteada {
      height: 0;
      border-top: 2px dashed;
      background: transparent;
    }
    .mc-det {
      display: block;
      font-size: 10px;
      font-weight: 400;
      line-height: 1.5;
      color: var(--muted-foreground);
    }
    .mc-nota {
      margin: 0;
      font-size: 11px;
      line-height: 1.5;
      color: var(--muted-foreground);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MetricasComparadas {
  readonly lineas = input.required<readonly LineaComparada[]>();
  readonly metricas = input.required<Readonly<Record<string, MetricasHistorico | null>>>();

  protected readonly caption = CAPTION_METRICAS;
  protected readonly columnaDatos = COLUMNA_DATOS_PASADOS;
  protected readonly filas = computed(() =>
    FILAS_METRICAS.map((f) => ({
      etiqueta: f.etiqueta,
      ayuda: f.ayuda,
      valores: this.lineas().map((l) => {
        const m = this.metricas()[l.id];
        return m ? f.valor(m) : { texto: '—' };
      }),
    })),
  );
  protected readonly nota = computed(() => notaMetricas(this.lineas(), this.metricas()));
}
