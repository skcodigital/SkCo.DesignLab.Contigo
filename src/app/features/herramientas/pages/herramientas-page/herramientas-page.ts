import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { AvisoStore } from '@core/state/aviso.store';
import {
  CATALOGOS,
  FiltroHerramienta,
  Herramienta,
  SeccionHerramientas,
} from '@features/herramientas/data/herramientas.mock';
import { porCategoria } from '@features/herramientas/utils/herramientas';

/** Aviso al abrir una herramienta: en el laboratorio aún no hay herramientas. */
const AVISO = 'Las herramientas aún no están en el laboratorio.';

/**
 * «Herramientas» (menús Comercial y Operativo): catálogo de recursos con filtros por categoría.
 * La sección llega como `data` de la ruta. Sigue el diseño de «Simuladores» (Figma «Portal Contigo»).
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

  /** Con withComponentInputBinding, una ruta sin `data.seccion` deja el input en undefined: se toma Comercial. */
  readonly seccion = input<SeccionHerramientas | undefined>('comercial');

  protected readonly rutaInicio = `/${RUTAS.inicio}`;
  protected readonly catalogo = computed(() => CATALOGOS[this.seccion() ?? 'comercial']);
  /** Al cambiar de sección se vuelve a «Todo». */
  protected readonly filtro = linkedSignal<SeccionHerramientas | undefined, FiltroHerramienta>({
    source: this.seccion,
    computation: () => 'todo',
  });
  protected readonly herramientas = computed(() => porCategoria(this.filtro(), this.catalogo().herramientas));

  /** La flecha siempre va al paso atrás. */
  protected volver(): void {
    this.location.back();
  }

  protected abrir(h: Herramienta): void {
    this.aviso.mostrar(`${h.titulo}: ${AVISO}`);
  }
}
