import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { TEXTOS } from '../../constants/textos';
import { NotificacionesStore } from '../../state/notificaciones.store';
import { NotifLista } from '../lista/lista';
import { NotifVacio } from '../vacio/vacio';

/** Panel de la campana: «Tus notificaciones» con las pestañas «Sin leer» y «Todas». */
@Component({
  selector: 'nc-notif-panel',
  imports: [RouterLink, NotifLista, NotifVacio],
  templateUrl: './panel.html',
  styleUrl: './panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotifPanel {
  /** Pide cerrar el panel (al ir a una alerta o a la página) */
  readonly cerrar = output<void>();

  protected readonly store = inject(NotificacionesStore);
  protected readonly textos = TEXTOS;
  protected readonly rutaNotificaciones = `/${RUTAS.notificaciones}`;
  protected readonly pestana = signal<'sin-leer' | 'todas'>('sin-leer');
  protected readonly visibles = computed(() =>
    this.pestana() === 'sin-leer' ? this.store.sinLeer() : this.store.todas(),
  );
}
