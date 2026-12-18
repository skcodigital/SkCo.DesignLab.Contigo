import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { AvisoStore } from '@core/state/aviso.store';
import { MODULOS, ModuloDashboard, moduloPorId, ModuloId } from '../../data/modulos';
import { ModulosStore } from '../../state/modulos.store';

/** Segundos de «Estoy configurando tu dashboard...» con su contador (en el Figma, 10 s; en el lab, menos). */
const CARGA_S = 5;

/**
 * Modal «Selecciona los módulos que deseas tener en tu pantalla de inicio» (Figma Onboarding 2 y 3): tarjetas de
 * módulos (clic = seleccionar/quitar), previsualización del último seleccionado (o del que se mira con el ojo) y
 * flecha que guarda, muestra «Estoy configurando tu dashboard...» y cierra con los módulos elegidos.
 */
@Component({
  selector: 'nc-elegir-modulos',
  templateUrl: './elegir-modulos.html',
  styleUrl: './elegir-modulos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cerrar()' },
})
export class ElegirModulos {
  private readonly store = inject(ModulosStore);
  private readonly avisos = inject(AvisoStore);

  protected readonly modulos = MODULOS;
  protected readonly elegidos = signal<ReadonlySet<ModuloId>>(new Set(this.store.orden()));
  /** Módulo en la previsualización: el último que se seleccionó o el que se miró con el ojo. */
  protected readonly vistaId = signal<ModuloId | null>(this.store.previa());
  protected readonly vista = computed<ModuloDashboard | null>(() => {
    const id = this.vistaId();
    return id ? moduloPorId(id) : null;
  });
  protected readonly cargando = signal(false);
  protected readonly segundos = signal(CARGA_S);

  private readonly caja = viewChild<ElementRef<HTMLElement>>('caja');
  private readonly titulo = viewChild<ElementRef<HTMLElement>>('titulo');
  private readonly velo = viewChild<ElementRef<HTMLElement>>('velo');
  private volverA: HTMLElement | null = document.activeElement as HTMLElement | null;
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    // Sobre todo el contenido (el inicio crea sus propias capas) y foco en el título al abrir.
    afterRenderEffect(() => {
      const velo = this.velo()?.nativeElement;
      if (velo && velo.parentElement !== document.body) document.body.appendChild(velo);
      const caja = this.caja()?.nativeElement;
      if (caja && !caja.contains(document.activeElement)) this.titulo()?.nativeElement.focus();
    });
    inject(DestroyRef).onDestroy(() => {
      clearInterval(this.timer);
      this.velo()?.nativeElement.remove();
    });
  }

  protected alternar(id: ModuloId): void {
    if (moduloPorId(id).estado === 'pronto') return;
    const s = new Set(this.elegidos());
    if (s.has(id)) {
      s.delete(id);
      if (this.vistaId() === id) this.vistaId.set([...s].at(-1) ?? null);
    } else {
      s.add(id);
      this.vistaId.set(id);
    }
    this.elegidos.set(s);
  }

  /** El ojo: muestra ese módulo en la previsualización sin cambiar la selección. */
  protected mirar(id: ModuloId, e: Event): void {
    e.stopPropagation();
    this.vistaId.set(id);
  }

  protected continuar(): void {
    this.cargando.set(true);
    this.segundos.set(CARGA_S);
    this.timer = setInterval(() => {
      const quedan = this.segundos() - 1;
      if (quedan > 0) {
        this.segundos.set(quedan);
        return;
      }
      clearInterval(this.timer);
      this.store.aplicarSeleccion(this.elegidos());
      this.store.cerrarElegir();
      this.avisos.mostrar('Tu pantalla de inicio quedó personalizada.');
    }, 1000);
  }

  protected cerrar(): void {
    if (this.cargando()) return;
    this.store.cerrarElegir();
    if (this.volverA?.isConnected) this.volverA.focus();
  }

  protected clicVelo(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cerrar();
  }

  /** Mantiene el foco dentro de la modal con Tab / Shift+Tab. */
  protected atraparFoco(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;
    const focos = [...(this.caja()?.nativeElement.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [])];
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
