import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, ElementRef, input, signal, viewChild } from '@angular/core';
import { FOTOS_INMUEBLES } from '@features/ficha-cliente/data/productos.mock';
import { Inmueble } from '@features/ficha-cliente/interfaces/productos';

/**
 * Pestaña Inmuebles del FIC Inmobiliario Cerrado «Comprar para arrendar» (Figma Portal Clientes 2.0): los inmuebles
 * donde está invertido el dinero, con filtro por ciudad, y el detalle del inmueble elegido al lado.
 */
@Component({
  selector: 'nc-producto-inmuebles',
  templateUrl: './producto-inmuebles.html',
  styleUrl: './producto-inmuebles.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductoInmuebles {
  readonly inmuebles = input.required<readonly Inmueble[]>();

  /** Carpeta del blob con las fotos (escritorio «D», móvil «M»). */
  protected readonly fotos = FOTOS_INMUEBLES;

  /** Ciudad del filtro ('' = todas). */
  protected readonly ciudad = signal('');
  private readonly elegidoId = signal<string | null>(null);

  protected readonly ciudades = computed(() => [...new Set(this.inmuebles().map((i) => i.ciudad))].sort());
  protected readonly visibles = computed(() => {
    const c = this.ciudad();
    return c ? this.inmuebles().filter((i) => i.ciudad === c) : this.inmuebles();
  });
  /** El elegido si sigue en la lista filtrada; si no, el primero visible. */
  protected readonly elegido = computed<Inmueble | undefined>(() => {
    const lista = this.visibles();
    return lista.find((i) => i.id === this.elegidoId()) ?? lista[0];
  });

  // ---- Selector de ciudades (lista propia, patrón «listbox» con teclado) ----
  protected readonly abierto = signal(false);
  /** Opción resaltada (hover o flechas). */
  protected readonly activa = signal(0);
  protected readonly opciones = computed(() => [
    { valor: '', texto: 'Todas las ciudades' },
    ...this.ciudades().map((c) => ({ valor: c, texto: c })),
  ]);
  private readonly disparador = viewChild<ElementRef<HTMLButtonElement>>('disparador');
  private readonly lista = viewChild<ElementRef<HTMLUListElement>>('lista');

  constructor() {
    // Al abrir, el foco pasa a la lista y la opción activa queda a la vista.
    afterRenderEffect(() => {
      const ul = this.lista()?.nativeElement;
      if (!ul) return;
      if (document.activeElement !== ul) ul.focus();
      ul.querySelector<HTMLElement>(`#in-op-${this.activa()}`)?.scrollIntoView({ block: 'nearest' });
    });
  }

  protected alternar(): void {
    if (this.abierto()) this.cerrar();
    else this.abrir();
  }

  private abrir(): void {
    this.activa.set(Math.max(0, this.opciones().findIndex((o) => o.valor === this.ciudad())));
    this.abierto.set(true);
  }

  private cerrar(devolverFoco = true): void {
    this.abierto.set(false);
    if (devolverFoco) this.disparador()?.nativeElement.focus();
  }

  protected elegirCiudad(valor: string): void {
    this.ciudad.set(valor);
    this.cerrar();
  }

  protected teclaBoton(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.abrir();
    }
  }

  protected teclaLista(e: KeyboardEvent): void {
    const n = this.opciones().length;
    switch (e.key) {
      case 'ArrowDown':
        this.activa.update((i) => Math.min(n - 1, i + 1));
        break;
      case 'ArrowUp':
        this.activa.update((i) => Math.max(0, i - 1));
        break;
      case 'Home':
        this.activa.set(0);
        break;
      case 'End':
        this.activa.set(n - 1);
        break;
      case 'Enter':
      case ' ':
        this.elegirCiudad(this.opciones()[this.activa()].valor);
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
    e.stopPropagation();
  }

  /** Clic o foco fuera del selector: se cierra. */
  protected alSalirFoco(e: FocusEvent): void {
    const dentro = e.relatedTarget instanceof Node && (e.currentTarget as HTMLElement).contains(e.relatedTarget);
    if (!dentro && this.abierto()) this.cerrar(false);
  }

  protected elegir(i: Inmueble): void {
    this.elegidoId.set(i.id);
  }
}
