import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconoAsistente =
  | 'balanza'
  | 'calendario'
  | 'cerrar'
  | 'circulo-check'
  | 'circulo-exclamacion'
  | 'circulo-x'
  | 'figuras'
  | 'lista-check'
  | 'medalla'
  | 'senal'
  | 'sobre'
  | 'tarjeta-id'
  | 'triangulo-alerta'
  | 'usuario'
  | 'usuario-corona'
  | 'usuario-escudo'
  | 'usuarios';

/**
 * Ícono SVG del asistente (trazo 2, `currentColor`, 1em) en lugar de la fuente de íconos del portal: hereda color y
 * tamaño como el glifo. Equivalencias:
 *
 * | Producción                          | Aquí                |
 * | ----------------------------------- | ------------------- |
 * | icon-Id-card-line                   | tarjeta-id          |
 * | icon-List-check-line                | lista-check         |
 * | icon-Shapes-line                    | figuras             |
 * | icon-User-crown-line                | usuario-corona      |
 * | icon-signs-post                     | senal               |
 * | icon-User-line / icon-Users-line    | usuario / usuarios  |
 * | icon-Envelope-line                  | sobre               |
 * | icon-user-shield                    | usuario-escudo      |
 * | icon-Scale-balanced-line            | balanza             |
 * | icon-Calendar-line / icon-Award-line | calendario / medalla |
 * | icon-Circle-check-line / icon-Circle-xmark-line | circulo-check / circulo-x |
 * | icon-circle-exclamation-line        | circulo-exclamacion |
 * | icon-Triangle-exclamation-line      | triangulo-alerta    |
 * | icon-Xmark-line                     | cerrar              |
 */
@Component({
  selector: 'nc-rp-icono-asistente',
  templateUrl: './icono.html',
  styleUrl: './icono.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class RpIconoAsistente {
  readonly nombre = input.required<IconoAsistente>();
}
