import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { AvisoStore } from '@core/state/aviso.store';
import { FILTROS, FiltroSimulador, Simulador, SIMULADORES } from '@features/simuladores/data/simuladores.mock';

/** Aviso al abrir un simulador: en el laboratorio aún no hay simuladores. */
const AVISO = 'Los simuladores aún no están en el laboratorio.';

/**
 * «Simuladores» (menú Comercial): catálogo de herramientas de simulación con filtros por categoría.
 * Diseño de Figma «Portal Contigo» (pantalla simuladores).
 */
@Component({
  selector: 'nc-simuladores-page',
  templateUrl: './simuladores-page.html',
  styleUrl: './simuladores-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimuladoresPage {
  private readonly location = inject(Location);
  private readonly aviso = inject(AvisoStore);
  private readonly router = inject(Router);

  protected readonly filtros = FILTROS;
  protected readonly filtro = signal<FiltroSimulador>('todo');
  protected readonly simuladores = computed(() => {
    const f = this.filtro();
    return f === 'todo' ? SIMULADORES : SIMULADORES.filter((s) => s.categoria === f);
  });

  /** La flecha siempre va al paso atrás. */
  protected volver(): void {
    this.location.back();
  }

  protected abrir(s: Simulador): void {
    if (s.ruta) void this.router.navigateByUrl(s.ruta);
    else this.aviso.mostrar(`${s.titulo}: ${AVISO}`);
  }
}
