import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RpHistorial } from '../../components/historial/historial';

/**
 * Recomendación profesional desde el menú (Afiliaciones → «Recomendación profesional 🏆»): las recomendaciones del
 * asesor a futuros clientes, sin ficha de cliente. La del cliente es la pestaña «Recomendación Prof.» de la ficha.
 */
@Component({
  selector: 'nc-recomendacion-page',
  imports: [RpHistorial],
  template: `<nc-rp-historial vista="asesor" [rp]="rp()" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecomendacionPage {
  /** Query param `?rp=`: abre esa recomendación, p. ej. desde una notificación */
  readonly rp = input<string>();
}
