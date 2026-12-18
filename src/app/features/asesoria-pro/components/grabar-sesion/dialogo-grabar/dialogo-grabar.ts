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
  FORMAS_REUNION,
  PASOS_COMPARTIR,
  TEXTO_CONSENTIMIENTO,
  TEXTOS_SESION,
} from '../../../constants/textos-sesion';
import type { Compartir, FormaReunion, ModoGrabacion } from '../../../utils/sesion-grabada';

/**
 * Antes de grabar (DialogoGrabar del laboratorio de Lovable): el asesor confirma que el cliente autorizó la grabación y
 * elige cómo es la reunión. Presencial graba el micrófono («Conversación»: no se sabe quién habla). Las virtuales graban
 * el micrófono («Asesor») y lo que el asesor comparte en la ventana del navegador («Cliente»): la pestaña de Teams o Meet
 * si la reunión es en el navegador, o la pantalla completa con el audio del sistema si es en la app de Teams. Como esa
 * ventana no ofrece la pestaña de Contigo y no trae el audio activo, antes se dice qué elegir en ella. Si ya hay una
 * transcripción, se sigue con la misma forma. La autorización se confirma cada vez. Anatomía de la modal de misión de
 * prueba (variante grafito).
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
  /** La forma de reunión de la transcripción que ya hay: se sigue en ella con la misma */
  readonly formaFija = input<FormaReunion | null>(null);
  readonly empezar = output<{ modo: ModoGrabacion; compartir: Compartir | null }>();

  protected readonly t = TEXTOS_SESION;
  protected readonly consentimiento = TEXTO_CONSENTIMIENTO;
  protected readonly formas = FORMAS_REUNION;
  protected readonly acepta = signal(false);
  protected readonly forma = signal<FormaReunion | null>(null);
  private readonly elegida = computed(
    () => FORMAS_REUNION.find((f) => f.forma === this.forma()) ?? null,
  );
  protected readonly listo = computed(() => this.acepta() && this.elegida() !== null);
  /** En las virtuales, lo que hay que hacer en la ventana para compartir del navegador */
  protected readonly pasos = computed(() => {
    const c = this.elegida()?.compartir;
    return c ? PASOS_COMPARTIR[c] : null;
  });

  private readonly caja = viewChild<ElementRef<HTMLElement>>('caja');
  private volverA: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const abierto = this.abierto();
      untracked(() => {
        this.ui.set('pp-md-abierta', abierto);
        // Cada vez que se abre: sin autorización marcada y con la forma de la transcripción que ya hay
        if (abierto) {
          this.acepta.set(false);
          this.forma.set(this.formaFija());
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
    const f = this.elegida();
    if (!this.listo() || !f) return;
    this.empezar.emit({ modo: f.modo, compartir: f.compartir });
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
