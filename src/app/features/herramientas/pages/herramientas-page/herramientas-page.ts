import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { AvisoStore } from '@core/state/aviso.store';
import { FiltroHerramienta, FILTROS, Herramienta } from '@features/herramientas/data/herramientas.mock';
import { porCategoria } from '@features/herramientas/utils/herramientas';

/** Aviso al abrir una herramienta: en el laboratorio aún no hay herramientas. */
const AVISO = 'Las herramientas aún no están en el laboratorio.';

/**
 * «Herramientas» (menú Comercial): catálogo de recursos comerciales con filtros por categoría.
 * Sigue el diseño de «Simuladores» (Figma «Portal Contigo»).
 */
@Component({
  selector: 'nc-herramientas-page',
  imports: [RouterLink],
  templateUrl: './herramientas-page.html',
  styleUrl: './herramientas-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HerramientasPage {
  private readonly location = inject(Location);
  private readonly aviso = inject(AvisoStore);

  protected readonly rutaInicio = `/${RUTAS.inicio}`;
  protected readonly filtros = FILTROS;
  protected readonly filtro = signal<FiltroHerramienta>('todo');
  protected readonly herramientas = computed(() => porCategoria(this.filtro()));

  /** La flecha siempre va al paso atrás. */
  protected volver(): void {
    this.location.back();
  }

  protected abrir(h: Herramienta): void {
    this.aviso.mostrar(`${h.titulo}: ${AVISO}`);
  }
}
