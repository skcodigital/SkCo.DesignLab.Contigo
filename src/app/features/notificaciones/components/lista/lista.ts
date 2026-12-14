import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { TEXTOS } from '../../constants/textos';
import type { Notificacion } from '../../interfaces/notificacion';
import { NotificacionesStore } from '../../state/notificaciones.store';
import { fechaNotificacion } from '../../utils/notificaciones';

/** Lista de alertas (panel de la campana y página): las sin leer resaltadas con un punto verde. */
@Component({
  selector: 'nc-notif-lista',
  templateUrl: './lista.html',
  styleUrl: './lista.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotifLista {
  readonly notificaciones = input.required<readonly Notificacion[]>();
  /** Al tocar una alerta (el panel se cierra) */
  readonly elegida = output<Notificacion>();

  protected readonly store = inject(NotificacionesStore);
  protected readonly textos = TEXTOS;
  protected readonly fecha = fechaNotificacion;

  protected abrir(n: Notificacion): void {
    this.elegida.emit(n);
    this.store.abrir(n);
  }
}
