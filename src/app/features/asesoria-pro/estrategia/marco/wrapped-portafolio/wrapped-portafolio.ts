import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { DatosEstrategia } from '../../state/datos-estrategia';
import { EstrategiaStore } from '../../state/estrategia.store';
import { diapositivasDe, Segmento } from './diapositivas';

/**
 * «Resumen del portafolio» (wrapped): los datos más relevantes de Portafolio, uno por pantalla, para abrir la
 * conversación. Se avanza con «Siguiente», las flechas del teclado o tocando los lados de la tarjeta; no avanza solo.
 * Usa los mismos datos que la parte Portafolio (los contratos marcados o los de la misión). Va al `body` para quedar
 * encima del journey, con el estándar de modales (velo blanco 94 %).
 */
@Component({
  selector: 'nc-wrapped-portafolio',
  imports: [DecimalPipe],
  templateUrl: './wrapped-portafolio.html',
  styleUrl: './wrapped-portafolio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WrappedPortafolio {
  private readonly datos = inject(DatosEstrategia);
  private readonly store = inject(EstrategiaStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly abierta = model(false);

  private readonly caja = viewChild<ElementRef<HTMLElement>>('caja');
  private readonly cerrarBtn = viewChild<ElementRef<HTMLButtonElement>>('cerrarBtn');

  protected readonly i = signal(0);

  private readonly contratos = computed(
    () =>
      this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? []).contratos ?? [],
  );
  protected readonly diapositivas = computed(() =>
    diapositivasDe({
      nombre: this.datos.cliente.nombre,
      diagnostico: this.datos.diagnostico(this.contratos()),
      desempeno: this.datos.desempeno(this.contratos(), '12m').filas,
    }),
  );
  protected readonly actual = computed(() => this.diapositivas()[this.i()] ?? null);
  protected readonly esUltima = computed(() => this.i() >= this.diapositivas().length - 1);

  private origen: HTMLElement | null = null;

  // ---- Gráficas ----
  /** Radio de la dona (viewBox 200) */
  protected readonly R = 72;
  private readonly circ = 2 * Math.PI * 72;
  /** Las 100 celdas de la cuadrícula de liquidez */
  protected readonly celdas = Array.from({ length: 100 }, (_, n) => n);
  protected readonly floor = Math.floor;
  protected readonly redondo = (v: number) => Math.round(v);

  /** Arcos de la dona con 2px de separación entre segmentos (empieza arriba) */
  protected arcos(segmentos: readonly Segmento[]) {
    const gap = segmentos.length > 1 ? 2 : 0;
    let acum = 0;
    return segmentos.map((s) => {
      const largo = (s.pct / 100) * this.circ;
      const a = {
        etiqueta: s.etiqueta,
        pct: s.pct,
        color: s.color,
        dash: `${Math.max(0, largo - gap)} ${this.circ}`,
        offset: -acum,
      };
      acum += largo;
      return a;
    });
  }

  protected resumenDona(segmentos: readonly Segmento[]): string {
    return segmentos.map((s) => `${s.etiqueta} ${Math.round(s.pct)} %`).join(', ');
  }

  // ---- Pantalla completa (para mostrarle al cliente) ----
  protected readonly completa = signal(false);

  protected pantallaCompleta(): void {
    const caja = this.caja()?.nativeElement;
    if (!caja) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void caja.requestFullscreen?.();
  }

  constructor() {
    // Al body: encima del journey (que es otro diálogo) y sin heredar su tema oscuro
    afterNextRender(() => document.body.appendChild(this.host.nativeElement));
    const alCambiar = () => this.completa.set(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', alCambiar);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('fullscreenchange', alCambiar);
      this.host.nativeElement.remove();
    });
  }

  /** Abre desde el CTA: vuelve a la primera y deja el foco en la tarjeta */
  abrir(origen: HTMLElement | null): void {
    this.origen = origen;
    this.i.set(0);
    this.abierta.set(true);
    setTimeout(() => this.cerrarBtn()?.nativeElement.focus());
  }

  protected cerrar(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    this.abierta.set(false);
    this.origen?.focus();
  }

  protected siguiente(): void {
    if (this.esUltima()) this.cerrar();
    else this.i.update((n) => n + 1);
  }

  protected anterior(): void {
    this.i.update((n) => Math.max(0, n - 1));
  }

  protected ir(n: number): void {
    this.i.set(n);
  }

  protected repetir(): void {
    this.i.set(0);
  }

  /** Tocar el tercio izquierdo vuelve; el resto avanza (como las historias) */
  protected tocar(ev: MouseEvent): void {
    if ((ev.target as HTMLElement).closest('button')) return;
    const caja = this.caja()?.nativeElement;
    if (!caja) return;
    const { left, width } = caja.getBoundingClientRect();
    if (ev.clientX - left < width / 3) this.anterior();
    else this.siguiente();
  }

  /** Teclado: flechas para moverse, Escape cierra solo el resumen (no el journey) y el foco no sale de la tarjeta */
  protected tecla(ev: KeyboardEvent): void {
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      this.cerrar();
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      if (!this.esUltima()) this.siguiente();
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      this.anterior();
    } else if (ev.key === 'Tab') {
      const caja = this.caja()?.nativeElement;
      const focos = caja ? [...caja.querySelectorAll<HTMLElement>('button:not([disabled])')] : [];
      if (!focos.length) return;
      const primero = focos[0];
      const ultimo = focos[focos.length - 1];
      if (ev.shiftKey && document.activeElement === primero) {
        ev.preventDefault();
        ultimo.focus();
      } else if (!ev.shiftKey && document.activeElement === ultimo) {
        ev.preventDefault();
        primero.focus();
      }
    }
  }

  protected clicVelo(ev: MouseEvent): void {
    if (ev.target === ev.currentTarget) this.cerrar();
  }
}
