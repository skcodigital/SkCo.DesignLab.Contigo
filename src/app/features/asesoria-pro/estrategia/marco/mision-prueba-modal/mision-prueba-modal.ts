import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { UiStore } from '@core/state/ui.store';
import { MOTIVOS_MISION, MotivoMision, TEXTOS_ESTRATEGIA } from '../../constants/textos';

/**
 * «Misión de prueba» del laboratorio: el motor transversal de misiones aún no emite misiones de revisión de estrategia,
 * así que el asesor crea una con su motivo antes de abrir el journey. Queda en el navegador, marcada como «laboratorio».
 * Misma anatomía que la modal de descartar misión (variante grafito en modo misión).
 */
@Component({
  selector: 'nc-mision-prueba-modal',
  templateUrl: './mision-prueba-modal.html',
  styleUrl: './mision-prueba-modal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'abierta() && cerrar()' },
})
export class MisionPruebaModal {
  private readonly ui = inject(UiStore);

  readonly abierta = model(false);
  readonly crear = output<MotivoMision>();

  protected readonly motivos = MOTIVOS_MISION;
  protected readonly textos = TEXTOS_ESTRATEGIA;
  protected readonly descripcion = TEXTOS_ESTRATEGIA.misionTexto(TEXTOS_ESTRATEGIA.titulo);
  protected readonly motivo = signal<MotivoMision>('revision-periodica');

  private readonly caja = viewChild<ElementRef<HTMLElement>>('caja');
  private volverA: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const abierta = this.abierta();
      untracked(() => this.ui.set('pp-md-abierta', abierta));
    });
    // Al abrir: foco en el motivo elegido y se recuerda a dónde devolver el foco al cerrar
    afterRenderEffect(() => {
      if (!this.abierta()) return;
      const caja = this.caja()?.nativeElement;
      if (!caja || caja.contains(document.activeElement)) return;
      this.volverA = document.activeElement as HTMLElement | null;
      caja.querySelector<HTMLInputElement>('input[type="radio"]:checked')?.focus();
    });
  }

  protected confirmar(): void {
    this.crear.emit(this.motivo());
    this.cerrar(false);
  }

  protected cerrar(devolverFoco = true): void {
    this.abierta.set(false);
    this.motivo.set('revision-periodica');
    const destino = this.volverA;
    this.volverA = null;
    if (devolverFoco && destino?.isConnected) destino.focus();
  }

  protected clicVelo(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cerrar();
  }

  /** Mantiene el foco dentro de la modal con Tab / Shift+Tab. */
  protected atraparFoco(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;
    const caja = this.caja()?.nativeElement;
    if (!caja) return;
    const focos = [...caja.querySelectorAll<HTMLElement>('button,input')].filter(
      (x) => !(x as HTMLButtonElement).disabled && x.offsetParent !== null,
    );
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
