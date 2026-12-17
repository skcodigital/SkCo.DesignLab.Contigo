import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { EN_TELEFONO } from '@core/vista-previa/vista-previa';
import { DatosEstrategia } from '../../state/datos-estrategia';
import { EstrategiaStore } from '../../state/estrategia.store';
import { diapositivasDe, type Diapositiva, Segmento } from './diapositivas';

/**
 * «Resumen del portafolio» (wrapped): los datos más relevantes de Portafolio, uno por pantalla, para abrir la
 * conversación. Se avanza con «Siguiente», las flechas del teclado o tocando los lados de la tarjeta; no avanza solo.
 * Usa los mismos datos que la parte Portafolio (los contratos marcados o los de la misión). Va al `body` para quedar
 * encima del journey, con el estándar de modales (velo blanco 94 %).
 */
@Component({
  selector: 'nc-wrapped-portafolio',
  imports: [DecimalPipe, NgTemplateOutlet],
  templateUrl: './wrapped-portafolio.html',
  styleUrl: './wrapped-portafolio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WrappedPortafolio {
  private readonly datos = inject(DatosEstrategia);
  private readonly store = inject(EstrategiaStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly abierta = model(false);
  /** Diapositivas ya armadas (p. ej. el resumen de la estrategia del paso 3); sin ellas, las del portafolio */
  readonly propias = input<readonly Diapositiva[] | null>(null);
  /** Leyenda fija bajo la diapositiva (disclaimer) */
  readonly leyenda = input<string | null>(null);
  /** Abre en modo oscuro (como el journey); se puede cambiar con el botón de la barra */
  readonly oscuroInicial = input(false);
  protected readonly oscuro = signal(false);
  /** Lo que se ve si no hay diapositivas */
  readonly vacio = input({
    titulo: 'No hay datos del portafolio',
    texto: 'Marca al menos un contrato con saldo para ver la presentación.',
  });

  private readonly caja = viewChild<ElementRef<HTMLElement>>('caja');
  private readonly cerrarBtn = viewChild<ElementRef<HTMLButtonElement>>('cerrarBtn');

  protected readonly i = signal(0);

  private readonly contratos = computed(
    () =>
      this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? []).contratos ?? [],
  );
  protected readonly diapositivas = computed(() =>
    this.propias() ?? diapositivasDe({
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
  protected arcos(segmentos: readonly { etiqueta: string; pct: number; color: string }[]) {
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

  /** Trazo SVG de una serie en un lienzo de 320×160, con la escala común de todas las series */
  protected trazo(valores: readonly number[], todas: readonly { valores: readonly number[] }[]): string {
    const vs = todas.flatMap((t) => t.valores);
    const min = Math.min(...vs);
    const max = Math.max(...vs);
    const rango = max - min || 1;
    const n = Math.max(1, valores.length - 1);
    return valores
      .map((v, k) => `${k ? 'L' : 'M'}${((k / n) * 320).toFixed(1)},${(150 - ((v - min) / rango) * 140).toFixed(1)}`)
      .join(' ');
  }

  protected maxPares(filas: readonly { a: number; b: number }[]): number {
    return Math.max(1, ...filas.flatMap((f) => [f.a, f.b]));
  }

  protected resumenDona(segmentos: readonly { etiqueta: string; pct: number }[]): string {
    return segmentos.map((s) => `${s.etiqueta} ${Math.round(s.pct)} %`).join(', ');
  }

  // ---- Pantalla completa (para mostrarle al cliente) ----
  protected readonly completa = signal(false);

  /**
   * En la vista «Móvil» del laboratorio (la app dentro del teléfono) la pantalla completa del navegador ocupa todo el
   * monitor y se vería la versión de escritorio: ahí «ampliar» llena solo la pantalla del teléfono
   */
  private readonly enTelefono = inject(EN_TELEFONO);
  protected readonly ampliada = signal(false);

  protected pantallaCompleta(): void {
    if (this.enTelefono) {
      this.ampliada.update((v) => !v);
      this.completa.set(this.ampliada());
      return;
    }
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

  // ---- Descargar en PDF ----
  protected readonly imprimiendo = signal(false);

  /**
   * Todas las diapositivas, una por página, en la impresión del navegador («Guardar como PDF»). `archivo`: el nombre
   * que sugiere el navegador (el título de la página mientras se imprime)
   */
  descargarPdf(archivo?: string): void {
    if (!this.diapositivas().length) return;
    archivo ??=
      (this.propias() ? 'Estrategia actual vs nueva' : 'Resumen del portafolio') + ` - ${this.datos.cliente.nombre}`;
    const titulo = document.title;
    const raiz = document.documentElement;
    this.imprimiendo.set(true);
    raiz.classList.add('nc-imprimiendo');
    const fin = () => {
      raiz.classList.remove('nc-imprimiendo');
      document.title = titulo;
      this.imprimiendo.set(false);
      window.removeEventListener('afterprint', fin);
    };
    window.addEventListener('afterprint', fin);
    setTimeout(() => {
      document.title = archivo ?? document.title;
      window.print();
    }, 50);
  }

  /** Abre desde el CTA: vuelve a la primera y deja el foco en la tarjeta */
  abrir(origen: HTMLElement | null): void {
    this.origen = origen;
    this.oscuro.set(this.oscuroInicial());
    this.i.set(0);
    this.abierta.set(true);
    setTimeout(() => this.cerrarBtn()?.nativeElement.focus());
  }

  protected cerrar(): void {
    this.ampliada.set(false);
    this.completa.set(false);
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
