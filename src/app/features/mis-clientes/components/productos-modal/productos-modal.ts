import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { ClienteCartera } from '@features/mis-clientes/data/mis-clientes.mock';
import { fechaCorta, pesos } from '@features/mis-clientes/utils/cartera';

/** Detalle de los productos (contratos) de un cliente de «Mis clientes». */
@Component({
  selector: 'nc-productos-modal',
  templateUrl: './productos-modal.html',
  styleUrl: './productos-modal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cerrar.emit()' },
})
export class ProductosModal {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly cliente = input.required<ClienteCartera>();
  readonly cerrar = output<void>();

  protected readonly pesos = pesos;
  protected readonly fecha = fechaCorta;

  private readonly x = viewChild<ElementRef<HTMLButtonElement>>('x');

  constructor() {
    afterNextRender(() => this.x()?.nativeElement.focus());
  }

  protected cedula(cc: string): string {
    return Number(cc).toLocaleString('es-CO').replace(/,/g, '.');
  }

  protected clicVelo(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cerrar.emit();
  }

  /** Mantiene el foco dentro de la modal con Tab / Shift+Tab. */
  protected atraparFoco(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;
    const focos = [...this.host.nativeElement.querySelectorAll<HTMLElement>('button')];
    const primero = focos[0];
    const ultimo = focos[focos.length - 1];
    if (e.shiftKey && document.activeElement === primero) {
      e.preventDefault();
      ultimo?.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero?.focus();
    }
  }
}
