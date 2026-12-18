import { afterRenderEffect, ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { ModulosStore } from '../../state/modulos.store';

/**
 * «Personalizar» del inicio (Figma Listbox 33265:11046): «Elegir módulos» abre la modal de selección y
 * «Organizar Pantalla inicial» pone los módulos en modo edición. Cada opción explica qué hace con un tooltip.
 */
@Component({
  selector: 'nc-personalizar-menu',
  templateUrl: './personalizar-menu.html',
  styleUrl: './personalizar-menu.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PersonalizarMenu {
  protected readonly modulos = inject(ModulosStore);
  protected readonly abierto = signal(false);
  protected readonly activa = signal(0);
  private readonly boton = viewChild.required<ElementRef<HTMLButtonElement>>('boton');
  private readonly lista = viewChild<ElementRef<HTMLUListElement>>('lista');

  protected readonly opciones = [
    { id: 'elegir', texto: 'Elegir módulos', nuevo: true, ayuda: 'Selecciona los módulos que aparecerán en tu pantalla inicial' },
    {
      id: 'organizar',
      texto: 'Organizar Pantalla inicial',
      nuevo: false,
      ayuda: 'Mueve, cambia de tamaño o elimina los módulos según tu preferencia.',
    },
  ] as const;

  constructor() {
    afterRenderEffect(() => {
      const ul = this.lista()?.nativeElement;
      if (ul && document.activeElement !== ul) ul.focus();
    });
  }

  protected alternar(): void {
    this.activa.set(0);
    this.abierto.update((v) => !v);
  }

  private cerrar(devolverFoco = true): void {
    this.abierto.set(false);
    if (devolverFoco) this.boton().nativeElement.focus();
  }

  /** Globo de novedad: abre «Elegir módulos» mostrando Logros y se apaga. */
  protected irALogros(): void {
    this.modulos.ocultarNovedadLogros();
    this.modulos.abrirElegir('logros');
  }

  protected elegir(id: 'elegir' | 'organizar'): void {
    this.cerrar(false);
    if (id === 'elegir') this.modulos.abrirElegir();
    else this.modulos.organizar();
  }

  protected teclaBoton(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!this.abierto()) this.alternar();
    }
  }

  protected teclaLista(e: KeyboardEvent): void {
    switch (e.key) {
      case 'ArrowDown':
        this.activa.set(1);
        break;
      case 'ArrowUp':
        this.activa.set(0);
        break;
      case 'Enter':
      case ' ':
        this.elegir(this.opciones[this.activa()].id);
        break;
      case 'Escape':
        this.cerrar();
        break;
      case 'Tab':
        this.cerrar(false);
        return;
      default:
        return;
    }
    e.preventDefault();
  }

  protected salirFoco(e: FocusEvent): void {
    const dentro = e.relatedTarget instanceof Node && (e.currentTarget as HTMLElement).contains(e.relatedTarget);
    if (!dentro && this.abierto()) this.cerrar(false);
  }
}
