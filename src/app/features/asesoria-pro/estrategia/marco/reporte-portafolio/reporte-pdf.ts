import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject } from '@angular/core';

/**
 * Lleva lo que contiene al body, para imprimirlo solo (el journey es un diálogo y lo demás se oculta al imprimir).
 * En pantalla no se ve; al imprimir con `nc-imprimiendo-reporte` en <html>, es lo único que sale.
 */
@Component({
  selector: 'nc-reporte-pdf',
  template: '<ng-content />',
  styles: ':host{display:none}',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportePdf {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    afterNextRender(() => document.body.appendChild(this.host.nativeElement));
    inject(DestroyRef).onDestroy(() => this.host.nativeElement.remove());
  }
}
