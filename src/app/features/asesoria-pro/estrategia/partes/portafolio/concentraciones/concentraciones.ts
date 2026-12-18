import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Concentracion } from '../../../logica/estrategia/concentracion';
import {
  AYUDA_CONCENTRACIONES,
  filasConcentracion,
  FUENTE_CONCENTRACIONES,
  PREFIJO_FUENTE_CONCENTRACIONES,
  SIN_CONCENTRACION,
  TITULO_CONCENTRACIONES,
} from '../../../logica/estrategia/parte-portafolio';
import { Fuente } from '../../../piezas/fuente/fuente';
import { Seccion } from '../../../piezas/seccion/seccion';
import { SinDato } from '../../../piezas/sin-dato/sin-dato';

/** «Concentraciones» de la parte Portafolio: cuánto pesa lo más grande (el portafolio, los tres mayores y el emisor) */
@Component({
  selector: 'nc-es-concentraciones',
  imports: [Seccion, Fuente, SinDato],
  template: `
    <nc-es-seccion [titulo]="titulo" [ayuda]="ayuda">
      @if (filas().length) {
        <ul class="es-conc">
          @for (f of filas(); track f.etiqueta) {
            <li>
              <span class="es-conc-e">{{ f.etiqueta }}</span>
              <span class="es-conc-v" [class.es-conc-v--alerta]="f.alerta">{{ f.valor }}</span>
            </li>
          }
        </ul>
      } @else {
        <nc-es-sin-dato [texto]="sinDato" />
      }
      <nc-es-fuente [texto]="fuente" [fecha]="hasta()" [prefijo]="prefijo" />
    </nc-es-seccion>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .es-conc {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: 14px;
      line-height: 20px;
    }
    .es-conc li {
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
    .es-conc-e {
      color: var(--muted-foreground);
    }
    .es-conc-v {
      color: var(--foreground);
    }
    .es-conc-v--alerta {
      font-weight: 600;
      color: var(--warning);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Concentraciones {
  readonly c = input.required<Concentracion>();
  /** Fecha de los saldos */
  readonly hasta = input<string | null>(null);

  protected readonly titulo = TITULO_CONCENTRACIONES;
  protected readonly ayuda = AYUDA_CONCENTRACIONES;
  protected readonly sinDato = SIN_CONCENTRACION;
  protected readonly fuente = FUENTE_CONCENTRACIONES;
  protected readonly prefijo = PREFIJO_FUENTE_CONCENTRACIONES;
  protected readonly filas = computed(() => filasConcentracion(this.c()));
}
