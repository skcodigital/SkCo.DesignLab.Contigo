import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { tituloPerfil, type TipoPerfil } from '../../logica/portafolios/principales';

/**
 * El punto de color del perfil de un portafolio, antes de su nombre (principales.ts): siempre con el nombre del perfil
 * en el título y para lectores de pantalla, nunca solo el color. Sin tipo no hay punto, pero queda su espacio para que
 * los nombres de la lista sigan alineados.
 */
@Component({
  selector: 'nc-es-punto-perfil',
  template: `@if (tipo(); as t) {
    <i [class]="'pp pp--' + t" [title]="titulo()" aria-hidden="true"></i
    ><span class="sr">{{ titulo() }}. </span>
  }`,
  styleUrl: './punto-perfil.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PuntoPerfil {
  readonly tipo = input<TipoPerfil | null>(null);

  protected readonly titulo = computed(() => {
    const t = this.tipo();
    return t ? tituloPerfil(t) : '';
  });
}
