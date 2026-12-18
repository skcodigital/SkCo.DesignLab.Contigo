import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { resaltar } from '../../../utils/resaltar';

interface Ubicacion {
  top: number;
  left: number;
  width: number;
}

/**
 * Campo con sugerencias (reemplaza `ngbTypeahead` con `ngb-highlight`): busca 200 ms después de escribir, resalta lo
 * escrito, se maneja con flechas, Enter, Tab y Escape. Lo escrito también sube al estado (como `ngModelChange`).
 * La lista se pinta fija bajo el campo para que no la recorte el scroll de la tabla ni de la modal.
 */
@Component({
  selector: 'nc-rp-autocompletar',
  templateUrl: './autocompletar.html',
  styleUrl: './autocompletar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpAutocompletar {
  readonly valor = input('');
  readonly buscar = input.required<(termino: string) => readonly string[]>();
  readonly placeholder = input('');
  /** `formulario`: campo del paso de identificación; `tabla`: campo dentro de la tabla de productos */
  readonly variante = input<'formulario' | 'tabla'>('formulario');
  readonly invalido = input(false);
  readonly deshabilitado = input(false);

  readonly cambiar = output<string>();
  readonly desenfocar = output<void>();

  private readonly campo = viewChild.required<ElementRef<HTMLInputElement>>('campo');
  protected readonly resultados = signal<readonly string[]>([]);
  protected readonly activo = signal(0);
  protected readonly ubicacion = signal<Ubicacion | null>(null);
  private readonly termino = signal('');
  private temporizador?: ReturnType<typeof setTimeout>;
  private ultimoTermino: string | null = null;
  private readonly reubicar = () => this.ubicar();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.temporizador);
      this.quitarEscuchas();
    });
  }

  protected trozos(resultado: string) {
    return resaltar(resultado, this.termino());
  }

  protected alEscribir(texto: string): void {
    this.cambiar.emit(texto);
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.buscarAhora(texto), 200);
  }

  protected alTeclear(e: KeyboardEvent): void {
    const total = this.resultados().length;
    if (!total) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.activo.update((i) => (i + (e.key === 'ArrowDown' ? 1 : total - 1)) % total);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      this.elegir(this.resultados()[this.activo()]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.cerrar();
    }
  }

  protected elegir(resultado: string): void {
    this.ultimoTermino = resultado;
    this.campo().nativeElement.value = resultado;
    this.cambiar.emit(resultado);
    this.cerrar();
  }

  protected alSalir(): void {
    this.cerrar();
    this.desenfocar.emit();
  }

  private buscarAhora(texto: string): void {
    if (texto === this.ultimoTermino) return;
    this.ultimoTermino = texto;
    this.termino.set(texto);
    const resultados = this.buscar()(texto);
    this.resultados.set(resultados);
    this.activo.set(0);
    if (resultados.length) this.abrir();
    else this.cerrar();
  }

  private abrir(): void {
    this.ubicar();
    document.addEventListener('scroll', this.reubicar, true);
    window.addEventListener('resize', this.reubicar);
  }

  private cerrar(): void {
    this.resultados.set([]);
    this.ubicacion.set(null);
    this.quitarEscuchas();
  }

  private quitarEscuchas(): void {
    document.removeEventListener('scroll', this.reubicar, true);
    window.removeEventListener('resize', this.reubicar);
  }

  /** Medida del campo para pintar la lista justo debajo */
  private ubicar(): void {
    const r = this.campo().nativeElement.getBoundingClientRect();
    this.ubicacion.set({ top: r.bottom + 2, left: r.left, width: r.width });
  }
}
