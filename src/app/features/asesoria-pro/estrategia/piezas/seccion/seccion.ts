import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Tarjeta de una sección dentro de una parte: título, explicación corta y contenido. Lo que va a la derecha del título
 * (selectores, chips) se proyecta con el atributo `extra`.
 */
@Component({
  selector: 'nc-es-seccion',
  template: `
    <section class="es-sec">
      <div class="es-sec-h">
        <div class="es-sec-tx">
          <h2 class="es-sec-t">{{ titulo() }}</h2>
          @if (ayuda(); as a) {
            <p class="es-sec-a">{{ a }}</p>
          }
          <ng-content select="[ayuda]" />
        </div>
        <ng-content select="[extra]" />
      </div>
      <div class="es-sec-b"><ng-content /></div>
    </section>
  `,
  styleUrl: './seccion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Seccion {
  readonly titulo = input.required<string>();
  readonly ayuda = input<string | null>(null);
}
