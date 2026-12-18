import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Una parte de la comparación de Alternativas (Bloque de Comparacion en Wealth Navigator), con su título y su ayuda; lo
 * de la derecha del título (el periodo) se proyecta con el atributo `extra`. `descargable`: en el laboratorio de Lovable
 * el asesor la descarga en PNG con un botón de 28 px que aparece al pasar el puntero; el DesignLab no descarga, pero
 * conserva el espacio de ese botón (`::after`) para que el bloque se vea igual.
 */
@Component({
  selector: 'nc-es-bloque',
  template: `
    <section class="bl">
      <div class="bl-cab">
        <div class="bl-tx">
          <h3 class="bl-t">{{ titulo() }}</h3>
          @if (ayuda(); as a) {
            <p class="bl-a">{{ a }}</p>
          }
        </div>
        @if (descargable()) {
          <div class="bl-extra"><ng-content select="[extra]" /></div>
        }
      </div>
      <ng-content />
    </section>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .bl {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-top: 16px;
      border-top: 1px solid var(--border);
    }
    .bl-cab {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }
    .bl-tx {
      min-width: 0;
    }
    .bl-t {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      color: var(--foreground);
    }
    .bl-a {
      margin: 2px 0 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--muted-foreground);
    }
    .bl-extra {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      min-width: 0;
    }
    .bl-extra::after {
      content: '';
      flex: none;
      width: 28px;
      height: 28px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Bloque {
  readonly titulo = input.required<string>();
  readonly ayuda = input<string | null>(null);
  readonly descargable = input(false);
}
