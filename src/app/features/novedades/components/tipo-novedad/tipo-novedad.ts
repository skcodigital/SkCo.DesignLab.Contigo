import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TipoNovedad } from '@features/novedades/interfaces/novedad';

/** Etiqueta del tipo de novedad: Nuevo (lima), Mejora (gris) o Corrección (azul). */
@Component({
  selector: 'span[nc-tipo-novedad]',
  template: '{{ tipo() }}',
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      flex: none;
      padding: 2px 8px;
      border-radius: 9999px;
      background: var(--sk-color-surface-4);
      color: var(--sk-color-text);
      font-family: var(--sk-font-body);
      font-size: 11px;
      line-height: 16px;
      font-weight: 700;
      white-space: nowrap;
    }
    :host([data-tipo='Nuevo']) {
      background: var(--sk-color-lime);
      color: var(--sk-color-mission-bg);
    }
    :host([data-tipo='Corrección']) {
      background: var(--sk-color-info-soft);
      color: #00648f;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-tipo]': 'tipo()' },
})
export class TipoNovedadTag {
  readonly tipo = input.required<TipoNovedad>();
}
