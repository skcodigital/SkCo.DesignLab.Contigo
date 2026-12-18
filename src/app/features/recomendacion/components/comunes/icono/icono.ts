import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type NombreIconoRp =
  | 'archivo'
  | 'buscar'
  | 'cerrar'
  | 'chevron-derecha'
  | 'chevron-izquierda'
  | 'circulo-check'
  | 'circulo-exclamacion'
  | 'descargar'
  | 'editar'
  | 'lista-check'
  | 'mas'
  | 'ojo'
  | 'papelera'
  | 'sobre'
  | 'triangulo-alerta'
  | 'whatsapp';

/**
 * Ícono SVG (trazo 2, `currentColor`, 1em) en lugar de la fuente de íconos del portal: hereda el color y el tamaño
 * (`font-size`) igual que el glifo. Los que también usa el Monitor tienen el mismo trazo. Equivalencias:
 *
 * | Producción                          | Aquí                 |
 * | ----------------------------------- | -------------------- |
 * | icon-file-lines                     | archivo              |
 * | icon-Search-line                    | buscar               |
 * | icon-Xmark-line                     | cerrar               |
 * | icon-Chevron-right-solid            | chevron-derecha      |
 * | icon-Chevron-left-line              | chevron-izquierda    |
 * | icon-circle-exclamation-line        | circulo-exclamacion  |
 * | icon-Download-line                  | descargar            |
 * | icon-edit-green                     | editar               |
 * | icon-List-check-line                | lista-check          |
 * | icon-Plus-line                      | mas                  |
 * | icon-Eye-line                       | ojo                  |
 * | icon-Trash-line                     | papelera             |
 * | icon-Envelope-line                  | sobre                |
 * | icon-Triangle-exclamation-line      | triangulo-alerta     |
 * | icon-whatsapp-line                  | whatsapp             |
 */
@Component({
  selector: 'nc-rp-icono',
  templateUrl: './icono.html',
  styleUrl: './icono.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class RpIcono {
  readonly nombre = input.required<NombreIconoRp>();
}
