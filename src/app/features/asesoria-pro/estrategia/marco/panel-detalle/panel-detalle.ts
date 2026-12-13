import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { Icono } from '../../../components/icono/icono';
import { PestanaMercado } from '../../partes/portafolio/pestana-mercado/pestana-mercado';
import { EstrategiaUiStore, PestanaEstrategia } from '../../state/estrategia-ui.store';

interface Pestana {
  id: PestanaEstrategia;
  nombre: string;
}

/** Las pestañas que aportan las partes del journey, en orden (Portafolio: Mercado) */
const PESTANAS: readonly Pestana[] = [{ id: 'mercado', nombre: 'Mercado' }];

/**
 * Nivel 3: el panel de detalle del journey, uno solo para todo el recorrido, con las pestañas que aportan las partes.
 * Sale por encima de todo; Escape lo cierra sin cerrar el journey y devuelve el foco a donde estaba.
 */
@Component({
  selector: 'nc-panel-detalle-estrategia',
  imports: [Icono, PestanaMercado],
  templateUrl: './panel-detalle.html',
  styleUrl: './panel-detalle.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelDetalleEstrategia {
  protected readonly ui = inject(EstrategiaUiStore);
  protected readonly pestanas = PESTANAS;

  private readonly cerrarBtn = viewChild.required<ElementRef<HTMLButtonElement>>('cerrarBtn');
  private readonly volverA = inject(DOCUMENT).activeElement as HTMLElement | null;

  constructor() {
    afterNextRender(() => this.cerrarBtn().nativeElement.focus());
    inject(DestroyRef).onDestroy(() => {
      if (this.volverA?.isConnected) this.volverA.focus();
    });
  }

  protected cerrar(): void {
    this.ui.cerrarDetalle();
  }

  protected escape(e: Event): void {
    e.stopPropagation();
    this.cerrar();
  }
}
