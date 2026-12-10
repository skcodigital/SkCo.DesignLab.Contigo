import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { AvisoStore } from '@core/state/aviso.store';
import {
  AccionVinculacion,
  FILTROS,
  FiltroVinculacion,
  NOMBRE_LINEA,
  Vinculacion,
} from '@features/vinculaciones/data/vinculaciones.mock';
import { porLinea } from '@features/vinculaciones/utils/vinculaciones';

/** Aviso al usar una acción: en el laboratorio aún no hay flujos de vinculación. */
const AVISO = 'La vinculación digital aún no está en el laboratorio.';

/**
 * «Vinculaciones Digitales» (menú Afiliaciones): los productos para vincular clientes, con filtros por línea.
 * Sigue el diseño de «Simuladores» (Figma «Portal Contigo»); las pestañas de Contigo pasan a ser los filtros.
 */
@Component({
  selector: 'nc-vinculaciones-page',
  imports: [RouterLink],
  templateUrl: './vinculaciones-page.html',
  styleUrl: './vinculaciones-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VinculacionesPage {
  private readonly location = inject(Location);
  private readonly aviso = inject(AvisoStore);

  protected readonly rutaInicio = `/${RUTAS.inicio}`;
  protected readonly filtros = FILTROS;
  protected readonly nombreLinea = NOMBRE_LINEA;
  protected readonly filtro = signal<FiltroVinculacion>('todo');
  protected readonly vinculaciones = computed(() => porLinea(this.filtro()));

  /** La flecha siempre va al paso atrás. */
  protected volver(): void {
    this.location.back();
  }

  protected accion(v: Vinculacion, a: AccionVinculacion): void {
    this.aviso.mostrar(`${v.titulo} · ${a.texto}: ${AVISO}`);
  }
}
