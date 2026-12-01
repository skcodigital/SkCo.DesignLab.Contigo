import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { RpIcono } from '../../comunes/icono/icono';

/**
 * Página del menú sin ninguna recomendación (`.no-data-container`): la ilustración de producción, el título, el texto
 * y «Nueva recomendación».
 */
@Component({
  selector: 'nc-rp-portada',
  imports: [RpIcono],
  templateUrl: './portada.html',
  styleUrl: './portada.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpPortada {
  readonly nueva = output<void>();
}
