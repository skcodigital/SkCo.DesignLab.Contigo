import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ASESOR_RP } from '@features/recomendacion/data/recomendaciones.mock';
import { RecomendacionStore } from '@features/recomendacion/state/recomendacion.store';
import type { Notificacion } from '../interfaces/notificacion';
import { alertasRecomendacion } from '../utils/notificaciones';

/**
 * Notificaciones del asesor en sesión. Se derivan de los datos del laboratorio (hoy, las recomendaciones
 * profesionales que la operativa le asignó para aprobar); aquí solo se recuerda cuáles ya leyó. Sin I/O.
 * En producción vendrían de un servicio de alertas.
 */
@Injectable({ providedIn: 'root' })
export class NotificacionesStore {
  private readonly recomendaciones = inject(RecomendacionStore);
  private readonly router = inject(Router);
  private readonly _leidas = signal<ReadonlySet<string>>(new Set());

  readonly leidas = this._leidas.asReadonly();
  readonly todas = computed(() => alertasRecomendacion(this.recomendaciones.registros(), ASESOR_RP.nombre));
  readonly sinLeer = computed(() => this.todas().filter((n) => !this._leidas().has(n.id)));

  esLeida(n: Notificacion): boolean {
    return this._leidas().has(n.id);
  }

  marcarLeida(n: Notificacion): void {
    if (this.esLeida(n)) return;
    this._leidas.update((s) => new Set([...s, n.id]));
  }

  marcarTodas(): void {
    this._leidas.update((s) => new Set([...s, ...this.todas().map((n) => n.id)]));
  }

  /** Tocar una alerta: queda leída y lleva a lo que avisa (p. ej. la recomendación por aprobar). */
  abrir(n: Notificacion): void {
    this.marcarLeida(n);
    void this.router.navigate([n.destino.ruta], { queryParams: n.destino.query });
  }
}
