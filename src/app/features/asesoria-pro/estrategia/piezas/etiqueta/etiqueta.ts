import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type TonoEtiqueta = 'neutro' | 'marca' | 'aviso';

/** Etiqueta pequeña (dato, interpretación, referencia…) */
@Component({
  selector: 'nc-es-etiqueta',
  template: `<span class="es-etq" [class]="'es-etq es-etq--' + tono()"><ng-content /></span>`,
  styleUrl: './etiqueta.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Etiqueta {
  readonly tono = input<TonoEtiqueta>('neutro');
}
