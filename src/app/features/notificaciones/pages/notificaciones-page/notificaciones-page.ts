import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { NotifLista } from '../../components/lista/lista';
import { NotifVacio } from '../../components/vacio/vacio';
import { FILTROS, TEXTOS } from '../../constants/textos';
import type { FiltroNotificaciones, OrdenNotificaciones } from '../../interfaces/notificacion';
import { NotificacionesStore } from '../../state/notificaciones.store';
import { filtrarNotificaciones } from '../../utils/notificaciones';

/** «Notificaciones» (desde «Ver todas las notificaciones» de la campana): todas las alertas del asesor. */
@Component({
  selector: 'nc-notificaciones-page',
  imports: [RouterLink, NotifLista, NotifVacio],
  templateUrl: './notificaciones-page.html',
  styleUrl: './notificaciones-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificacionesPage {
  protected readonly store = inject(NotificacionesStore);
  protected readonly textos = TEXTOS;
  protected readonly filtros = FILTROS;
  protected readonly rutaInicio = `/${RUTAS.inicio}`;

  protected readonly filtro = signal<FiltroNotificaciones>('todas');
  protected readonly orden = signal<OrdenNotificaciones>('recientes');
  protected readonly termino = signal('');

  protected readonly visibles = computed(() =>
    filtrarNotificaciones(this.store.todas(), this.store.leidas(), this.filtro(), this.termino(), this.orden()),
  );
  /** Hay alertas pero la búsqueda (o el filtro «Leídas») no deja ninguna; «Sin leer» vacío es el vacío normal */
  protected readonly sinResultados = computed(
    () =>
      !this.visibles().length &&
      !!this.store.todas().length &&
      (!!this.termino().trim() || this.filtro() === 'leidas'),
  );

  protected alFiltrar(e: Event): void {
    this.filtro.set((e.target as HTMLSelectElement).value as FiltroNotificaciones);
  }

  protected alBuscar(e: Event): void {
    this.termino.set((e.target as HTMLInputElement).value);
  }

  protected alternarOrden(): void {
    this.orden.update((o) => (o === 'recientes' ? 'antiguas' : 'recientes'));
  }
}
