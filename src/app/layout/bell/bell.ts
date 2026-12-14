import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NotifPanel } from '@features/notificaciones/components/panel/panel';
import { NotificacionesStore } from '@features/notificaciones/state/notificaciones.store';

/**
 * Campana de notificaciones: el contador son las alertas sin leer del asesor (p. ej. recomendaciones
 * profesionales por aprobar) y al tocarla abre el panel «Tus notificaciones».
 */
@Component({
  selector: 'nc-bell',
  imports: [NotifPanel],
  template: `
    <button
      type="button"
      class="bell"
      [attr.aria-label]="etiqueta()"
      aria-haspopup="dialog"
      [attr.aria-expanded]="abierto()"
      (click)="abierto.set(!abierto())"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" /><path d="M10 21h4" /></svg>
      @if (store.sinLeer().length) {
        <b>{{ store.sinLeer().length }}</b>
      }
    </button>
    @if (abierto()) {
      <nc-notif-panel (cerrar)="abierto.set(false)" />
    }
  `,
  styleUrl: './bell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'alClicFuera($event)',
    '(document:keydown.escape)': 'abierto.set(false)',
  },
})
export class Bell {
  protected readonly store = inject(NotificacionesStore);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly abierto = signal(false);

  protected etiqueta(): string {
    const n = this.store.sinLeer().length;
    return n ? `Notificaciones, ${n} sin leer` : 'Notificaciones, sin pendientes';
  }

  /** Un clic fuera de la campana y del panel lo cierra */
  protected alClicFuera(e: MouseEvent): void {
    if (this.abierto() && !this.el.nativeElement.contains(e.target as Node)) this.abierto.set(false);
  }
}
