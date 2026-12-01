import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { NombreIconoRp, RpIcono } from '../icono/icono';

export type TipoAvisoRp = 'success' | 'info' | 'error' | 'warning';

export interface AccionModalRp {
  id: string;
  etiqueta: string;
  /** `primary`: botón verde relleno; `secondary`: con borde */
  tipo: 'primary' | 'secondary';
}

let consecutivo = 0;

/**
 * Modal de aviso de producción (`not-data-modal` abierta con `NgbModal`, `backdrop: 'static'`, `keyboard: false`,
 * `centered`, `size: 'md'` y las clases `modal-contigo-*`): ícono del color del tipo, título, descripción, la X para
 * cerrar y los botones de acción. No se cierra con Escape ni con un clic por fuera.
 *
 * Va en un `<dialog>` modal (capa superior) para quedar por encima del menú y el header aunque la monte un panel con
 * su propio `z-index`. Quien la usa la pinta con `@if` y la quita al recibir `accion` o `cerrar`.
 */
@Component({
  selector: 'nc-rp-modal-aviso',
  imports: [RpIcono],
  templateUrl: './modal-aviso.html',
  styleUrl: './modal-aviso.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpModalAviso {
  readonly titulo = input.required<string>();
  readonly descripcion = input('');
  readonly icono = input<NombreIconoRp>('circulo-exclamacion');
  readonly tipo = input<TipoAvisoRp>('info');
  readonly acciones = input<readonly AccionModalRp[]>([]);

  /** El id de la acción elegida */
  readonly accion = output<string>();
  /** La X (o el navegador cerró el diálogo) */
  readonly cerrar = output<void>();

  protected readonly idTitulo = `nc-rp-modal-aviso-${++consecutivo}`;
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    afterNextRender(() => {
      const d = this.dialogo().nativeElement;
      // jsdom (las pruebas) no tiene showModal: ahí el diálogo solo queda en el DOM.
      if (typeof d.showModal === 'function') {
        d.showModal();
      }
    });
  }
}
