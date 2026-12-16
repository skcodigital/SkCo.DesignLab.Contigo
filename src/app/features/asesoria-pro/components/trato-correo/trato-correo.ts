import { ChangeDetectionStrategy, Component, ElementRef, inject, input } from '@angular/core';
import { TratoCorreoStore } from '../../state/trato-correo.store';
import { ETIQUETA_TRATAMIENTO, TRATAMIENTOS, type Tratamiento } from '../../utils/correo-cliente';

let siguiente = 0;

/**
 * «En el correo, trata al cliente de: Usted · Tú» (como TratoDelCorreo del laboratorio de Lovable): bajo «Enviar resumen
 * de la conversación al cliente» en el Cierre de los dos journeys. La elección se recuerda (TratoCorreoStore) y cambia
 * el texto de «Ver resumen para el cliente». Un grupo de opciones con las flechas del teclado, con la forma de las
 * pastillas del journey (`.jw-chips`).
 */
@Component({
  selector: 'nc-trato-correo',
  templateUrl: './trato-correo.html',
  styleUrl: './trato-correo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TratoCorreo {
  private readonly store = inject(TratoCorreoStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly deshabilitado = input(false);

  protected readonly etiqueta = ETIQUETA_TRATAMIENTO;
  protected readonly opciones = TRATAMIENTOS;
  protected readonly trato = this.store.trato;
  protected readonly id = 'nc-trato-' + ++siguiente;

  protected elegir(t: Tratamiento): void {
    if (!this.deshabilitado()) this.store.elegir(t);
  }

  /** Flechas: pasa a la otra opción y la enfoca (como un grupo de radios) */
  protected mover(e: KeyboardEvent): void {
    if (
      !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) ||
      this.deshabilitado()
    )
      return;
    e.preventDefault();
    const i = this.opciones.findIndex((o) => o.id === this.trato());
    const paso = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    const n = (i + paso + this.opciones.length) % this.opciones.length;
    this.store.elegir(this.opciones[n].id);
    this.host.nativeElement.querySelectorAll<HTMLButtonElement>('[role="radio"]')[n]?.focus();
  }
}
