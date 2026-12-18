import { computed, effect, Injectable, signal } from '@angular/core';
import { NOVEDADES, VISTAS_INICIALES } from '../data/novedades.mock';
import { deLaSemana, sanearVistas } from '../utils/novedades';

/** Preferencia del asesor (solo en este navegador). */
const CLAVE_VISTAS = 'nc-novedades-vistas';

function leerVistas(): Set<string> {
  try {
    const guardado = localStorage.getItem(CLAVE_VISTAS);
    return guardado ? sanearVistas(JSON.parse(guardado), NOVEDADES) : new Set(VISTAS_INICIALES);
  } catch {
    return new Set(VISTAS_INICIALES);
  }
}

/** Qué novedades ya vio el asesor. Lo comparten el módulo de Inicio y el Centro de novedades. */
@Injectable({ providedIn: 'root' })
export class NovedadesStore {
  private readonly _vistas = signal<ReadonlySet<string>>(leerVistas());
  readonly vistas = this._vistas.asReadonly();

  readonly deEstaSemana = deLaSemana(NOVEDADES, 'actual');
  readonly vistasEstaSemana = computed(
    () => this.deEstaSemana.filter((n) => this._vistas().has(n.id)).length,
  );

  constructor() {
    effect(() => {
      const ids = [...this._vistas()];
      try {
        localStorage.setItem(CLAVE_VISTAS, JSON.stringify(ids));
      } catch {
        /* sin almacenamiento: dura lo que dure la página */
      }
    });
  }

  marcarVista(id: string): void {
    if (this._vistas().has(id)) return;
    this._vistas.update((v) => new Set(v).add(id));
  }
}
