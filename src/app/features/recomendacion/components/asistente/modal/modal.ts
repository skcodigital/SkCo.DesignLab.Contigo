import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';

/** Tamaño con que producción abre el asistente (`size` de ng-bootstrap): 800 o 1140px */
export type TamanoModalRp = 'lg' | 'xl';

/**
 * Modal centrada del asistente (reemplaza `NgbModal` con `centered`, `modal-contigo-dialog` y
 * `modal-contigo-backdrop`: fondo blanco al 90 %, diálogo sin borde, con sombra y esquinas de 16px). Escape o un
 * clic por fuera avisan con `descartar` (el `beforeDismiss` de producción) y quien la usa decide si cierra.
 *
 * Va en un `<dialog>` modal (capa superior) para quedar por encima del menú y el header aunque la monte un panel con
 * su propio `z-index`, igual que la modal de aviso de `components/comunes`.
 */
@Component({
  selector: 'nc-rp-modal',
  templateUrl: './modal.html',
  styleUrl: './modal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpModal {
  readonly tamano = input<TamanoModalRp>('xl');
  readonly etiqueta = input('');

  readonly descartar = output<void>();

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  private presionadoFuera = false;

  constructor() {
    afterNextRender(() => {
      const d = this.dialogo().nativeElement;
      // jsdom (las pruebas) no tiene showModal: ahí el diálogo solo queda en el DOM
      if (typeof d.showModal === 'function') d.showModal();
    });
  }

  /** Escape: el navegador cerraría el diálogo; aquí solo se avisa */
  protected alCancelar(e: Event): void {
    e.preventDefault();
    this.descartar.emit();
  }

  /** Solo descarta si el clic empezó y terminó fuera del diálogo */
  protected alPresionar(e: MouseEvent): void {
    this.presionadoFuera = e.target === this.dialogo().nativeElement;
  }

  protected alSoltar(e: MouseEvent): void {
    if (this.presionadoFuera && e.target === this.dialogo().nativeElement) this.descartar.emit();
    this.presionadoFuera = false;
  }
}
