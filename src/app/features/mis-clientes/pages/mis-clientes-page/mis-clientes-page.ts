import { ChangeDetectionStrategy, Component, ElementRef, signal, viewChild } from '@angular/core';
import { GraficasCartera } from '@features/mis-clientes/components/graficas-cartera/graficas-cartera';
import { InformesCartera } from '@features/mis-clientes/components/informes-cartera/informes-cartera';
import { TablaClientes } from '@features/mis-clientes/components/tabla-clientes/tabla-clientes';
import { IdOportunidad } from '@features/mis-clientes/data/mis-clientes.mock';
import { ACTUALIZACION } from '@features/mis-clientes/data/resumen.mock';

type Pestana = 'resumen' | 'detalle' | 'informes';

/**
 * «Mis clientes» (menú lateral), con la estructura del diseño «resumen asesores» de Figma: encabezado con
 * «Información», pestañas a todo el ancho (Resumen · Detalle de clientes · Informes), panel gris y fecha de actualización.
 */
@Component({
  selector: 'nc-mis-clientes-page',
  imports: [TablaClientes, GraficasCartera, InformesCartera],
  templateUrl: './mis-clientes-page.html',
  styleUrl: './mis-clientes-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MisClientesPage {
  protected readonly pestanas: readonly { id: Pestana; nombre: string }[] = [
    { id: 'resumen', nombre: 'Resumen' },
    { id: 'detalle', nombre: 'Detalle de clientes' },
    { id: 'informes', nombre: 'Informes' },
  ];
  protected readonly pestana = signal<Pestana>('resumen');
  protected readonly actualizacion = ACTUALIZACION;
  /** Oportunidad con la que se abre el detalle al venir desde una gráfica. */
  protected readonly oportunidad = signal<IdOportunidad | null>(null);

  private readonly info = viewChild<ElementRef<HTMLDialogElement>>('info');
  private readonly tabs = viewChild<ElementRef<HTMLElement>>('tabs');

  protected irATabla(op: IdOportunidad | null): void {
    this.oportunidad.set(op);
    this.pestana.set('detalle');
    window.scrollTo({ top: 0 });
  }

  /** Flechas, Inicio y Fin mueven entre pestañas (patrón de pestañas de WAI-ARIA). */
  protected teclaPestana(e: KeyboardEvent): void {
    const ids = this.pestanas.map((p) => p.id);
    const i = ids.indexOf(this.pestana());
    const destino =
      e.key === 'ArrowRight' ? (i + 1) % ids.length
      : e.key === 'ArrowLeft' ? (i - 1 + ids.length) % ids.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? ids.length - 1
      : -1;
    if (destino < 0) return;
    e.preventDefault();
    this.pestana.set(ids[destino]);
    this.tabs()?.nativeElement.querySelectorAll<HTMLButtonElement>('[role="tab"]')[destino]?.focus();
  }

  protected abrirInfo(): void {
    this.info()?.nativeElement.showModal();
  }

  protected cerrarInfo(): void {
    this.info()?.nativeElement.close();
  }

  /** Clic en el fondo del diálogo lo cierra. */
  protected clicFondo(e: MouseEvent): void {
    if (e.target === this.info()?.nativeElement) this.cerrarInfo();
  }
}
