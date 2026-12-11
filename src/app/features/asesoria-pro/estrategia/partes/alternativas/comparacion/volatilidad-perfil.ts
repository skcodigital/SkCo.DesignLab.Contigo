import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icono } from '../../../../components/icono/icono';
import { BarraVolatilidad } from '../../../piezas/barra-volatilidad/barra-volatilidad';
import {
  escalaVolatilidad,
  lecturaDistribucion,
  lecturaLinea,
  notaVolatilidadPerfil,
  SIN_VOLATILIDAD,
  type LineaComparada,
} from '../../../logica/estrategia/comparacion';
import type { MetricasHistorico } from '../../../logica/estrategia/historico';
import type { LecturaPerfil } from '../../../logica/estrategia/perfil-volatilidad';
import { fmtPct } from '../../../logica/portafolios/formato';

/**
 * «Volatilidad y perfil» (VolatilidadPerfil de Wealth Navigator): la de hoy y la de la distribución en el termómetro
 * del Monitor, con la lectura frente al perfil del cliente en la fila de la distribución.
 */
@Component({
  selector: 'nc-es-volatilidad-perfil',
  imports: [BarraVolatilidad, Icono],
  template: `
    <ul class="vp-lista">
      @for (f of filas(); track f.id; let i = $index) {
        <li>
          <div class="vp-fila">
            <span class="vp-n"
              ><i [style.background]="f.color" aria-hidden="true"></i
              ><span>{{ f.nombre }}</span></span
            >
            <span class="vp-v">{{ fmtPct(f.v) }}</span>
          </div>
          @if (f.v === null) {
            <p class="vp-l">{{ sinVolatilidad }}</p>
          } @else {
            <nc-es-barra-volatilidad [valor]="f.v" [escala]="escala()" [etiquetas]="i === 0" />
            @if (f.lectura; as l) {
              <p class="vp-l" [class.vp-l--alerta]="l.resaltar" [class.vp-l--ico]="l.icono">
                @switch (l.icono) {
                  @case ('ok') {
                    <svg class="vp-ok" viewBox="0 0 24 24" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                  }
                  @case ('alerta') {
                    <svg ncIcono="alerta" class="vp-alerta"></svg>
                  }
                }
                <span>{{ l.texto }}</span>
              </p>
            } @else if (f.banda) {
              <p class="vp-l">{{ f.banda }}</p>
            }
          }
        </li>
      }
    </ul>
    <p class="vp-nota">{{ nota() }}</p>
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
    .vp-lista {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .vp-lista li {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .vp-fila {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      column-gap: 12px;
    }
    .vp-n {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
      color: var(--foreground);
    }
    .vp-n i {
      flex: none;
      width: 8px;
      height: 8px;
      border-radius: 9999px;
    }
    .vp-n span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .vp-v {
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      font-variant-numeric: tabular-nums;
      color: var(--foreground);
    }
    .vp-l {
      font-size: 11px;
      line-height: 1.5;
      color: var(--muted-foreground);
    }
    .vp-l--ico {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .vp-l--alerta {
      align-items: flex-start;
      color: var(--foreground);
    }
    .vp-l svg {
      flex: none;
      width: 14px;
      height: 14px;
    }
    .vp-ok {
      fill: none;
      stroke: var(--primary);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .vp-alerta {
      margin-top: 1px;
      color: var(--warning);
    }
    .vp-nota {
      font-size: 11px;
      line-height: 1.5;
      color: var(--muted-foreground);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VolatilidadPerfil {
  readonly lineas = input.required<readonly LineaComparada[]>();
  readonly metricas = input.required<Readonly<Record<string, MetricasHistorico | null>>>();
  readonly lectura = input.required<LecturaPerfil>();
  /** La línea a la que se aplica la lectura frente al perfil (la distribución) */
  readonly idLectura = input.required<string>();
  /** Marcar como alerta la lectura que no corresponde al perfil; no en las mezclas Invested */
  readonly alertar = input(true);

  protected readonly sinVolatilidad = SIN_VOLATILIDAD;
  protected readonly fmtPct = fmtPct;
  protected readonly escala = computed(() => escalaVolatilidad(this.lineas(), this.metricas()));
  protected readonly filas = computed(() =>
    this.lineas().map((l) => {
      const v = this.metricas()[l.id]?.volatilidad ?? null;
      const propia = l.id === this.idLectura();
      return {
        id: l.id,
        nombre: l.nombre,
        color: l.color,
        v,
        lectura: propia ? lecturaDistribucion(this.lectura(), this.alertar()) : null,
        banda: !propia && v !== null ? lecturaLinea(v) : null,
      };
    }),
  );
  protected readonly nota = computed(() => notaVolatilidadPerfil(this.alertar()));
}
