import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, ElementRef, input, model, output, signal, viewChild } from '@angular/core';

export type Facilidad = 1 | 2 | 3 | 4 | 5;
export type DecisionInformada = 'si' | 'en-parte' | 'no';

export interface RespuestaEncuesta {
  facilidad: Facilidad;
  decision: DecisionInformada | null;
  util: string;
  mejora: string;
  /** 0 a 10 (tipo NPS). */
  recomendaria: number | null;
}

/**
 * Encuesta de experiencia de un journey (CTA de la alerta «Completaste…» en Planeación Pro y «Calificar experiencia»).
 * Cinco preguntas: facilidad (obligatoria), decisión informada, qué le sirvió más, qué mejoraría y si la recomendaría. Mismo diseño que
 * las modales de Planeación Pro (variante grafito en modo misión).
 */
@Component({
  selector: 'nc-encuesta-experiencia-modal',
  templateUrl: './encuesta-experiencia-modal.html',
  styleUrl: './encuesta-experiencia-modal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'abierta() && cerrar()' },
})
export class EncuestaExperienciaModal {
  readonly abierta = model(false);
  /** El journey que se califica (va en el título) */
  readonly journey = input('Acompañamiento al retirar');
  readonly enviar = output<RespuestaEncuesta>();

  protected readonly escala: readonly { v: Facilidad; t: string }[] = [
    { v: 1, t: 'Muy difícil' },
    { v: 2, t: 'Difícil' },
    { v: 3, t: 'Normal' },
    { v: 4, t: 'Fácil' },
    { v: 5, t: 'Muy fácil' },
  ];
  protected readonly opcionesDecision: readonly { v: DecisionInformada; t: string }[] = [
    { v: 'si', t: 'Sí' },
    { v: 'en-parte', t: 'En parte' },
    { v: 'no', t: 'No' },
  ];
  /** Escala 0–10 de «¿la recomendarías?». */
  protected readonly recomienda = Array.from({ length: 11 }, (_, i) => i);

  protected readonly facilidad = signal<Facilidad | null>(null);
  protected readonly decision = signal<DecisionInformada | null>(null);
  protected readonly util = signal('');
  protected readonly mejora = signal('');
  protected readonly recomendaria = signal<number | null>(null);
  protected readonly puedeEnviar = computed(() => this.facilidad() !== null);
  /** Tras enviar, la modal muestra la confirmación «¡Gracias…!». */
  protected readonly enviada = signal(false);

  private readonly caja = viewChild<ElementRef<HTMLElement>>('caja');
  private readonly titulo = viewChild<ElementRef<HTMLElement>>('titulo');
  private readonly listo = viewChild<ElementRef<HTMLButtonElement>>('listo');
  private volverA: HTMLElement | null = null;

  constructor() {
    // Al abrir: foco en el título y se recuerda a dónde devolver el foco al cerrar.
    afterRenderEffect(() => {
      if (!this.abierta() || this.enviada()) return;
      const caja = this.caja()?.nativeElement;
      if (!caja || caja.contains(document.activeElement)) return;
      this.volverA = document.activeElement as HTMLElement | null;
      this.titulo()?.nativeElement.focus();
    });
    // Confirmación: foco en «Entendido».
    afterRenderEffect(() => {
      if (this.enviada()) this.listo()?.nativeElement.focus();
    });
  }

  protected valor(e: Event): string {
    return (e.target as HTMLTextAreaElement).value;
  }

  protected confirmar(): void {
    const facilidad = this.facilidad();
    if (facilidad === null) return;
    this.enviar.emit({
      facilidad,
      decision: this.decision(),
      util: this.util().trim(),
      mejora: this.mejora().trim(),
      recomendaria: this.recomendaria(),
    });
    this.facilidad.set(null);
    this.decision.set(null);
    this.util.set('');
    this.mejora.set('');
    this.recomendaria.set(null);
    this.enviada.set(true);
  }

  protected cerrar(): void {
    this.abierta.set(false);
    this.enviada.set(false);
    const destino = this.volverA;
    this.volverA = null;
    if (destino?.isConnected) destino.focus();
  }

  protected clicVelo(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cerrar();
  }

  /** Mantiene el foco dentro de la modal con Tab / Shift+Tab. */
  protected atraparFoco(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;
    const focos = [
      ...(this.caja()?.nativeElement.querySelectorAll<HTMLElement>('button:not([disabled]), input, textarea') ?? []),
    ];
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
