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
import { RouterLink } from '@angular/router';
import { Tooltip } from '@features/monitor/components/comunes/tooltip/tooltip';

/** Un dato del cliente en la modal: etiqueta, valor y ayuda opcional (tooltip). */
export interface DatoCliente {
  readonly etiqueta: string;
  readonly valor: string;
  readonly ayuda?: string;
}

/**
 * Información del cliente en móvil (Figma Portal Clientes 2.0, «Modal inmueble» 55029:25805): título, datos en dos
 * columnas (etiqueta gris de 12px y valor en negrilla de 16px) y botón «Regresar».
 */
@Component({
  selector: 'nc-cliente-modal',
  imports: [RouterLink, Tooltip],
  templateUrl: './cliente-modal.html',
  styleUrl: './cliente-modal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cerrar.emit()' },
})
export class ClienteModal {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly nombre = input.required<string>();
  /** Ruta de la ficha del cliente: el nombre del título lleva a ella. */
  readonly ficha = input.required<string>();
  readonly datos = input.required<readonly DatoCliente[]>();
  readonly cerrar = output<void>();

  private readonly x = viewChild<ElementRef<HTMLButtonElement>>('x');

  constructor() {
    afterNextRender(() => this.x()?.nativeElement.focus());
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
