import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { FichaTecnica } from '../../../interfaces/ficha-tecnica';
import type { AnalisisFicha } from '../../../logica/portafolios/analisis-ficha';
import { principalesFicha } from '../../../logica/portafolios/en-que-invierte';
import { Seccion } from '../../seccion/seccion';

/** Las principales inversiones de la ficha, con su tipo, sector y peso, y cuánto concentran (PrincipalesFicha) */
@Component({
  selector: 'nc-es-principales-ficha',
  imports: [Seccion],
  template: `
    @if (p(); as p) {
      <nc-es-seccion [titulo]="p.titulo" [ayuda]="p.ayuda">
        <div class="pf-marco">
          <table [class.ancha]="p.conTipo || p.conSector">
            <thead>
              <tr>
                <th class="pf-emisor">Emisor</th>
                @if (p.conTipo) {
                  <th>Tipo</th>
                }
                @if (p.conSector) {
                  <th>Sector</th>
                }
                <th class="pf-pct">% del portafolio</th>
              </tr>
            </thead>
            <tbody>
              @for (f of p.filas; track $index) {
                <tr>
                  <td class="pf-emisor">
                    <span [attr.title]="f.emisor">{{ f.emisor }}</span>
                  </td>
                  @if (p.conTipo) {
                    <td class="pf-tx">
                      @if (f.tipo) {
                        <span class="pf-tipo">
                          <span
                            class="pf-punto"
                            [style.background]="f.color"
                            aria-hidden="true"
                          ></span>
                          {{ f.tipo }}
                        </span>
                      } @else {
                        —
                      }
                    </td>
                  }
                  @if (p.conSector) {
                    <td class="pf-tx">{{ f.sector ?? '—' }}</td>
                  }
                  <td class="pf-pct">
                    <span class="pf-celda">
                      <span class="pf-barra" aria-hidden="true">
                        <span [style.width.%]="f.ancho" [style.background]="f.color"></span>
                      </span>
                      <span class="pf-v" [class.neg]="f.negativo">{{ f.pct }}</span>
                    </span>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </nc-es-seccion>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    :host:empty {
      display: none;
    }
    .pf-marco {
      overflow-x: auto;
    }
    table {
      width: 100%;
      min-width: 18rem;
      border-collapse: collapse;
      font-size: 12px;
      line-height: 16px;
    }
    table.ancha {
      min-width: 34rem;
    }
    thead {
      color: var(--muted-foreground);
    }
    thead tr {
      border-bottom: 1px solid var(--border);
    }
    th {
      padding: 6px 12px;
      font-weight: 500;
      text-align: left;
    }
    tbody tr {
      border-bottom: 1px solid color-mix(in oklab, var(--border) 60%, transparent);
    }
    tbody tr:last-child {
      border-bottom: 0;
    }
    td {
      padding: 6px 12px;
    }
    .pf-emisor {
      max-width: 16rem;
      padding-left: 0;
    }
    td.pf-emisor span {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 500;
      color: var(--foreground);
    }
    .pf-tx {
      white-space: nowrap;
      color: var(--muted-foreground);
    }
    .pf-tipo {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .pf-punto {
      width: 8px;
      height: 8px;
      border-radius: 9999px;
    }
    .pf-pct {
      padding-right: 0;
      text-align: right;
    }
    .pf-celda {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
    }
    .pf-barra {
      display: none;
      width: 80px;
      height: 6px;
      overflow: hidden;
      border-radius: 9999px;
      background: var(--muted);
    }
    .pf-barra span {
      display: block;
      height: 100%;
      border-radius: 9999px;
    }
    .pf-v {
      width: 64px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      text-align: right;
      color: var(--foreground);
    }
    .pf-v.neg {
      color: var(--destructive);
    }
    @media (min-width: 640px) {
      .pf-barra {
        display: block;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrincipalesFicha {
  readonly ficha = input.required<FichaTecnica>();
  readonly analisis = input.required<AnalisisFicha>();

  protected readonly p = computed(() => principalesFicha(this.ficha(), this.analisis()));
}
