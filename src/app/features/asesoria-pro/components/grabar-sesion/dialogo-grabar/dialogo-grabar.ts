import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { UiStore } from '@core/state/ui.store';
import {
  MODOS_GRABACION,
  TEXTO_CONSENTIMIENTO,
  TEXTOS_SESION,
} from '../../../constants/textos-sesion';
import type { ModoGrabacion } from '../../../utils/sesion-grabada';

/**
 * Antes de grabar (DialogoGrabar del laboratorio de Lovable): el asesor confirma que el cliente autorizó la grabación y
 * elige cómo es la reunión. Presencial graba el micrófono («Conversación»: no se sabe quién habla); virtual graba el
 * micrófono («Asesor») y la pestaña de Teams o Meet («Cliente»). Si ya hay una transcripción, se sigue con el mismo
 * modo. La autorización se confirma cada vez. Anatomía de la modal de misión de prueba (variante grafito).
 */
@Component({
  selector: 'nc-dialogo-grabar',
  templateUrl: './dialogo-grabar.html',
  styleUrl: './dialogo-grabar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogoGrabar {
  private readonly ui = inject(UiStore);

  readonly abierto = model(false);
  /** El modo de la transcripción que ya hay: se sigue en ella con el mismo */
  readonly modoFijo = input<ModoGrabacion | null>(null);
  readonly empezar = output<ModoGrabacion>();

  protected readonly t = TEXTOS_SESION;
  protected readonly consentimiento = TEXTO_CONSENTIMIENTO;
  protected readonly modos = MODOS_GRABACION;
  protected readonly acepta = signal(false);
  protected readonly modo = signal<ModoGrabacion | null>(null);
  protected readonly listo = computed(() => this.acepta() && this.modo() !== null);

  private readonly caja = viewChild<ElementRef<HTMLElement>>('caja');
  private volverA: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const abierto = this.abierto();
      untracked(() => {
        this.ui.set('pp-md-abierta', abierto);
        // Cada vez que se abre: sin autorización marcada y con el modo de la transcripción que ya hay
        if (abierto) {
          this.acepta.set(false);
          this.modo.set(this.modoFijo());
        }
      });
    });
    // Al abrir: foco en la autorización y se recuerda a dónde devolver el foco al cerrar
    afterRenderEffect(() => {
      if (!this.abierto()) return;
      const caja = this.caja()?.nativeElement;
      if (!caja || caja.contains(document.activeElement)) return;
      this.volverA = document.activeElement as HTMLElement | null;
      caja.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus();
    });
  }

  protected confirmar(): void {
    const m = this.modo();
    if (!this.listo() || !m) return;
    this.empezar.emit(m);
    this.cerrar();
  }

  protected cerrar(): void {
    this.abierto.set(false);
    const destino = this.volverA;
    this.volverA = null;
    if (destino?.isConnected) destino.focus();
  }

  protected clicVelo(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cerrar();
  }

  /** Escape cierra la modal sin cerrar el journey de atrás */
  protected escape(e: Event): void {
    e.stopPropagation();
    this.cerrar();
  }

  /** Mantiene el foco dentro de la modal con Tab / Shift+Tab */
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
