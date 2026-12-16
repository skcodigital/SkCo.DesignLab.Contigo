import { computed, DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { guardarLocal, leerLocal } from '@core/utils/safe-storage';

/** Pestañas del panel de detalle: en esta versión del journey solo Portafolio aporta una (Mercado) */
export type PestanaEstrategia = 'mercado';

/** Dónde se recuerda si el asesor deja a SAMI acoplado (en este navegador) */
const CLAVE_SAMI = 'nc-estrategia-sami';
/** Desde este ancho SAMI va al lado de la parte; más angosto, en el riel y a pantalla completa al abrirlo */
export const MEDIA_ESCRITORIO = '(min-width: 1024px)';

/**
 * Estado de UI del journey abierto: el panel de detalle (abierto y su pestaña) y SAMI (acoplado o recogido en el riel).
 * Se provee en `nc-estrategia`: muere al cerrar el journey; la pestaña se recuerda mientras está abierto y SAMI recuerda
 * si se dejó acoplado, como en el laboratorio de Lovable (useSamiDock: arranca recogido).
 */
@Injectable()
export class EstrategiaUiStore {
  private readonly _detalle = signal(false);
  readonly detalle = this._detalle.asReadonly();
  private readonly _pestana = signal<PestanaEstrategia>('mercado');
  readonly pestana = this._pestana.asReadonly();

  /** SAMI recogido en escritorio (se recuerda) */
  private readonly _recogido = signal(leerLocal(CLAVE_SAMI) !== 'acoplado');
  /** SAMI abierto en pantallas angostas (no se recuerda) */
  private readonly _chatMovil = signal(false);
  private readonly _escritorio = signal(true);
  readonly escritorio = this._escritorio.asReadonly();
  /** El chat de SAMI está a la vista */
  readonly chatAbierto = computed(() =>
    this._escritorio() ? !this._recogido() : this._chatMovil(),
  );
  /**
   * Modo presentación: en escritorio, con SAMI recogido, el asesor le muestra la pantalla al cliente y se oculta lo que
   * es solo para él (el acceso «Pregúntale a SAMI»). En pantallas angostas SAMI recogido es el modo normal de trabajo.
   */
  readonly presentando = computed(() => this._escritorio() && !this.chatAbierto());
  /** SAMI está preparando mensajes (indicador de escritura en el chat y anillo activo en el riel) */
  readonly samiEscribiendo = signal(false);

  constructor() {
    const win = inject(DOCUMENT).defaultView;
    if (typeof win?.matchMedia !== 'function') return;
    const mq = win.matchMedia(MEDIA_ESCRITORIO);
    this._escritorio.set(mq.matches);
    const cambio = (e: MediaQueryListEvent) => this._escritorio.set(e.matches);
    mq.addEventListener('change', cambio);
    inject(DestroyRef).onDestroy(() => mq.removeEventListener('change', cambio));
  }

  abrirDetalle(pestana?: PestanaEstrategia): void {
    if (pestana) this._pestana.set(pestana);
    this._detalle.set(true);
  }

  cerrarDetalle(): void {
    this._detalle.set(false);
  }

  elegirPestana(p: PestanaEstrategia): void {
    this._pestana.set(p);
  }

  /** Recoge o despliega a SAMI (también con Alt+S) */
  alternarSami(): void {
    if (this._escritorio()) {
      const recogido = !this._recogido();
      this._recogido.set(recogido);
      guardarLocal(CLAVE_SAMI, recogido ? 'recogido' : 'acoplado');
    } else {
      this._chatMovil.update((v) => !v);
    }
  }

  /** Abre a SAMI si está recogido («Pregúntale a SAMI») */
  abrirSami(): void {
    if (!this.chatAbierto()) this.alternarSami();
  }
}
