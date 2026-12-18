import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RpIcono } from '../icono/icono';

/**
 * Estado vacío del historial (`.empty-history`): ícono de lista en un círculo azul, título en negrita, texto gris y
 * la acción que se proyecte (un botón). Lo usan «sin recomendaciones» de la ficha y «sin resultados» del buscador.
 */
@Component({
  selector: 'nc-rp-vacio',
  imports: [RpIcono],
  template: `
    <div class="icono"><nc-rp-icono nombre="lista-check" /></div>
    <p class="titulo">{{ titulo() }}</p>
    <p class="texto">{{ texto() }}</p>
    <ng-content />
  `,
  styleUrl: './vacio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpVacio {
  readonly titulo = input.required<string>();
  readonly texto = input.required<string>();
}
