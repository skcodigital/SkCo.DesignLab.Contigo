import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GraficasCartera } from '@features/mis-clientes/components/graficas-cartera/graficas-cartera';
import { TablaClientes } from '@features/mis-clientes/components/tabla-clientes/tabla-clientes';
import { IdOportunidad, PERIODO } from '@features/mis-clientes/data/mis-clientes.mock';

type Vista = 'tabla' | 'graficas';

/**
 * «Mis clientes» (menú lateral): la cartera del asesor en tabla (a quién contactar primero)
 * o en gráficas (cómo se mueve). Diseño «Mis clientes en Contigo».
 */
@Component({
  selector: 'nc-mis-clientes-page',
  imports: [TablaClientes, GraficasCartera],
  template: `
    <section class="mcp" aria-labelledby="mcp-t">
      <header class="mcp-cab">
        <div class="mcp-tit">
          <h1 id="mcp-t">Mis clientes</h1>
          <p>{{ vista() === 'tabla' ? 'Tu cartera completa y a quién contactar primero.' : 'Así se mueve tu cartera · ' + periodo }}</p>
        </div>
        <div class="mcp-acc">
          @if (vista() === 'tabla') {
            <span class="mcp-rol">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z" /></svg>
              Vista según tu rol: <strong>Asesor</strong>
            </span>
          }
          <div class="mcp-vistas" role="group" aria-label="Tipo de vista">
            <button type="button" [attr.aria-pressed]="vista() === 'tabla'" (click)="vista.set('tabla')">Tabla</button>
            <button type="button" [attr.aria-pressed]="vista() === 'graficas'" (click)="vista.set('graficas')">Gráficas</button>
          </div>
        </div>
      </header>

      @if (vista() === 'tabla') {
        <nc-tabla-clientes [oportunidadInicial]="oportunidad()" />
      } @else {
        <nc-graficas-cartera (verTabla)="irATabla($event)" />
      }
    </section>
  `,
  styleUrl: './mis-clientes-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MisClientesPage {
  protected readonly vista = signal<Vista>('tabla');
  protected readonly periodo = PERIODO;
  /** Oportunidad con la que se abre la tabla al venir desde una gráfica. */
  protected readonly oportunidad = signal<IdOportunidad | null>(null);

  protected irATabla(op: IdOportunidad | null): void {
    this.oportunidad.set(op);
    this.vista.set('tabla');
    window.scrollTo({ top: 0 });
  }
}
