import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icono } from '../../../components/icono/icono';

/** Aviso de una parte: lo que no llegó (advertencia) o una nota (información) */
@Component({
  selector: 'nc-es-aviso',
  imports: [Icono],
  template: `
    <div class="es-aviso" [class.es-aviso--nota]="nota()">
      <svg [ncIcono]="nota() ? 'info' : 'alerta'"></svg>
      <p>
        <b>{{ titulo() }}.</b>&ngsp;<span>{{ texto() }}</span>
      </p>
    </div>
  `,
  styleUrl: './aviso.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Aviso {
  readonly titulo = input.required<string>();
  readonly texto = input.required<string>();
  readonly nota = input(false);
}
