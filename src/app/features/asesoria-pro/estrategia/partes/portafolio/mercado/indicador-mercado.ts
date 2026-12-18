import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Comparable, SerieComparable } from '../../../interfaces/contigo';
import {
  barrasMercado,
  ETIQUETA_SU_EXPOSICION,
  fechaIndicador,
  lineaMercado,
  valorIndicador,
} from '../../../logica/estrategia/mercado';
import { Etiqueta } from '../../../piezas/etiqueta/etiqueta';

/**
 * Un indicador de la barra de mercados (Indicador de Mercado.tsx en WN): su valor, la línea del último año si trae
 * puntos diarios, su variación a 1, 3, 6 y 12 meses en barras desde cero y su fecha de corte.
 */
@Component({
  selector: 'nc-es-indicador-mercado',
  imports: [Etiqueta],
  template: `
    <div class="es-ind" [class.es-ind--rel]="relacionado()">
      <div class="es-ind-h">
        <p class="es-ind-n" [title]="c().nombre">
          {{ c().nombre }}
          @if (relacionado()) {
            <span class="es-ind-etq"
              ><nc-es-etiqueta tono="marca">{{ suExposicion }}</nc-es-etiqueta></span
            >
          }
        </p>
        <p class="es-ind-v">{{ valor() }}</p>
      </div>
      @if (linea(); as l) {
        <svg
          class="es-ind-linea"
          viewBox="0 0 100 30"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polyline
            [attr.points]="l"
            fill="none"
            stroke="var(--primary)"
            stroke-width="1.5"
            vector-effect="non-scaling-stroke"
          />
        </svg>
      }
      <div class="es-ind-barras" role="img" [attr.aria-label]="barras().aria">
        @for (b of barras().barras; track b.etiqueta) {
          <div>
            <div class="es-ind-caja">
              <span class="es-ind-eje" aria-hidden="true"></span>
              @if (b.v !== null) {
                <span
                  class="es-ind-b"
                  [class.es-ind-b--baja]="b.v < 0"
                  [style.bottom]="b.v >= 0 ? '50%' : null"
                  [style.top]="b.v < 0 ? '50%' : null"
                  [style.height.px]="b.alto"
                ></span>
              }
            </div>
            <p class="es-ind-t">{{ b.texto }}</p>
            <p class="es-ind-e">{{ b.etiqueta }}</p>
          </div>
        }
      </div>
      @if (fecha(); as f) {
        <p class="es-ind-f">{{ f }}</p>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .es-ind {
      padding: 10px;
      border: 1px solid var(--border);
      border-radius: 16px;
      background: color-mix(in srgb, var(--background) 40%, transparent);
    }
    .es-ind--rel {
      border-color: color-mix(in srgb, var(--primary) 50%, transparent);
    }
    .es-ind-h {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
    }
    .es-ind-n {
      min-width: 0;
      margin: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 12px;
      font-weight: 600;
      line-height: 16px;
      color: var(--foreground);
    }
    .es-ind-etq {
      margin-left: 6px;
      vertical-align: middle;
    }
    .es-ind-v {
      margin: 0;
      font-family: var(--sk-font-heading);
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      font-variant-numeric: tabular-nums;
      color: var(--foreground);
    }
    .es-ind-linea {
      display: block;
      width: 100%;
      height: 32px;
      margin-top: 4px;
    }
    .es-ind-barras {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 6px;
      margin-top: 8px;
      text-align: center;
    }
    .es-ind-caja {
      position: relative;
      width: 100%;
      height: 48px;
      margin: 0 auto;
    }
    .es-ind-eje {
      position: absolute;
      top: 50%;
      right: 0;
      left: 0;
      height: 1px;
      background: var(--border);
    }
    .es-ind-b {
      position: absolute;
      left: 50%;
      width: 12px;
      border-radius: 8px;
      background: var(--primary);
      transform: translateX(-50%);
    }
    .es-ind-b--baja {
      background: var(--destructive);
    }
    .es-ind-t,
    .es-ind-e,
    .es-ind-f {
      margin: 0;
      font-size: 10px;
      line-height: 15px;
    }
    .es-ind-t {
      font-variant-numeric: tabular-nums;
      color: var(--foreground);
    }
    .es-ind-e,
    .es-ind-f {
      color: var(--muted-foreground);
    }
    .es-ind-f {
      margin-top: 4px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IndicadorMercado {
  readonly c = input.required<Comparable>();
  readonly serie = input<SerieComparable | null>(null);
  /** Se relaciona con la exposición del cliente (vista completa) */
  readonly relacionado = input(false);

  protected readonly suExposicion = ETIQUETA_SU_EXPOSICION;
  protected readonly valor = computed(() => valorIndicador(this.c()));
  protected readonly fecha = computed(() => fechaIndicador(this.c()));
  protected readonly barras = computed(() => barrasMercado(this.c(), this.serie()));
  protected readonly linea = computed(() => lineaMercado(this.serie()?.puntos ?? []));
}
