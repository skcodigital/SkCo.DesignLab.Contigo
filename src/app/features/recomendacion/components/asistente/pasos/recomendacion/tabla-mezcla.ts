import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Desglose de la mezcla sugerida: tabla de solo lectura (portafolio y %), como la tabla compartida de producción */
@Component({
  selector: 'nc-rp-tabla-mezcla',
  template: `
    <div class="tabla-contenedor">
      <table class="tabla">
        <thead>
          <tr>
            <th scope="col" style="width: 78%">
              <div class="encabezado"><span>Portafolio</span></div>
            </th>
            <th scope="col" style="width: 22%">
              <div class="encabezado"><span>%</span></div>
            </th>
          </tr>
        </thead>
        <tbody>
          @for (fila of filas(); track fila[0]) {
            <tr>
              <td style="width: 78%">
                <div class="celda inicio">
                  <p class="celda__texto">{{ fila[0] }}</p>
                </div>
              </td>
              <td style="width: 22%">
                <div class="celda fin negrilla">
                  <p class="celda__texto">{{ fila[1] }}%</p>
                </div>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styleUrl: './tabla-mezcla.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpTablaMezcla {
  /** [portafolio, %] */
  readonly filas = input.required<readonly (readonly [string, number])[]>();
}
