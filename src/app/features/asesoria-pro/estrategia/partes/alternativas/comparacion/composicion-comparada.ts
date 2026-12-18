import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  CAPTION_COMPOSICION,
  cambioClase,
  COLUMNA_CAMBIO,
  COLUMNA_CLASE,
  filasClaseComparada,
} from '../../../logica/estrategia/comparacion';
import type { ComposicionCliente } from '../../../logica/portafolios/composicion-cliente';
import { fondoDe } from '../../../logica/portafolios/en-que-esta-invertido';
import { fmtPct } from '../../../logica/portafolios/formato';
import { ColumnaComposicion, type PieColumna } from './columna-composicion';

/**
 * La composición por clase de activo de hoy y de la distribución, con la torta del Monitor (las clases agrupadas suman
 * 100 % en el centro), y lo que cambia en cada clase (ComposicionComparada de Wealth Navigator).
 */
@Component({
  selector: 'nc-es-composicion-comparada',
  imports: [ColumnaComposicion],
  template: `
    <div class="cc-cols">
      <nc-es-columna-composicion [titulo]="tituloHoy()" [c]="hoy()" [pie]="pieHoy()" />
      <nc-es-columna-composicion
        [titulo]="titulo()"
        [c]="propuesta()"
        [conPesos]="conPesos()"
        [pie]="piePropuesta()"
      />
    </div>
    @if (filas().length) {
      <div class="cc-tabla">
        <table>
          <caption class="sr">
            {{
              caption
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col" class="izq">{{ columnaClase }}</th>
              <th scope="col" class="med">{{ tituloHoy() }}</th>
              <th scope="col" class="med">{{ titulo() }}</th>
              <th scope="col">{{ columnaCambio }}</th>
            </tr>
          </thead>
          <tbody>
            @for (f of filas(); track f.id) {
              <tr>
                <th scope="row" class="izq">
                  <span class="cc-cl"
                    ><i [style.background]="f.fondo" aria-hidden="true"></i>{{ f.nombre }}</span
                  >
                </th>
                <td class="med">{{ fmtPct(f.hoy) }}</td>
                <td class="med">{{ fmtPct(f.despues) }}</td>
                <td [class.fuerte]="f.cambio.fuerte">{{ f.cambio.texto }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-width: 0;
    }
    .cc-cols {
      display: grid;
      gap: 16px;
    }
    @media (min-width: 768px) {
      .cc-cols {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    .cc-tabla {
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
    thead th.med {
      padding: 8px;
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
      color: var(--muted-foreground);
    }
    tbody td.med {
      padding: 6px 8px;
      color: var(--foreground);
    }
    tbody td.fuerte {
      font-weight: 600;
      color: var(--foreground);
    }
    th.izq,
    thead th.izq {
      text-align: left;
    }
    .cc-cl {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .cc-cl i {
      flex: none;
      width: 10px;
      height: 10px;
      border: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
      border-radius: 9999px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComposicionComparada {
  readonly hoy = input.required<ComposicionCliente>();
  readonly propuesta = input.required<ComposicionCliente>();
  readonly tituloHoy = input.required<string>();
  readonly titulo = input.required<string>();
  /** La distribución tiene saldo (no es una de aportes futuros) */
  readonly conPesos = input(true);
  readonly pieHoy = input<PieColumna | null>(null);
  readonly piePropuesta = input<PieColumna | null>(null);

  protected readonly caption = CAPTION_COMPOSICION;
  protected readonly columnaClase = COLUMNA_CLASE;
  protected readonly columnaCambio = COLUMNA_CAMBIO;
  protected readonly fmtPct = fmtPct;

  protected readonly filas = computed(() =>
    filasClaseComparada(this.hoy(), this.propuesta()).map((f) => ({
      ...f,
      fondo: fondoDe(f),
      cambio: cambioClase(f),
    })),
  );
}
