import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { AvisoStore } from '@core/state/aviso.store';
import { ElegirModulos } from '../../components/elegir-modulos/elegir-modulos';
import { IndicadoresMercado } from '../../components/indicadores-mercado/indicadores-mercado';
import { Logros } from '../../components/logros/logros';
import { LoNuevo } from '../../components/lo-nuevo/lo-nuevo';
import { PlaneacionSemana } from '../../components/planeacion-semana/planeacion-semana';
import { MODULOS, moduloPorId, ModuloId } from '../../data/modulos';
import { DashboardStore } from '../../state/dashboard.store';
import { ModulosStore } from '../../state/modulos.store';

/**
 * Inicio del asesor (Figma Portal Contigo · AMPLIADOS): indicadores de mercado, aviso y los módulos que el asesor
 * eligió en «Personalizar», en su orden. «Organizar Pantalla inicial» permite arrastrarlos (o moverlos con las
 * flechas) y quitarlos, con Cancelar / Guardar cambios. Los módulos aún no construidos muestran «en construcción».
 */
@Component({
  selector: 'nc-dashboard-page',
  imports: [IndicadoresMercado, PlaneacionSemana, LoNuevo, Logros, ElegirModulos],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DashboardStore],
})
export class DashboardPage {
  protected readonly modulos = inject(ModulosStore);
  private readonly avisos = inject(AvisoStore);

  protected readonly total = MODULOS.length;
  protected readonly modulo = moduloPorId;
  protected readonly arrastrado = signal<ModuloId | null>(null);
  protected readonly destino = signal<number | null>(null);

  constructor() {
    // Si se sale del inicio a medias, la organización no queda abierta.
    inject(DestroyRef).onDestroy(() => this.modulos.cancelarOrganizar());
  }

  protected cancelar(): void {
    this.modulos.cancelarOrganizar();
  }

  protected guardar(): void {
    this.modulos.guardarOrganizar();
    this.avisos.mostrar('Guardamos los cambios de tu pantalla de inicio.');
  }

  // ---- Arrastrar y soltar ----
  protected alArrastrar(e: DragEvent, id: ModuloId): void {
    if (!this.modulos.organizando()) return;
    this.arrastrado.set(id);
    e.dataTransfer?.setData('text/plain', id);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  }

  protected alPasar(e: DragEvent, i: number): void {
    if (!this.arrastrado()) return;
    e.preventDefault();
    this.destino.set(i);
  }

  protected alSoltar(e: DragEvent, i: number): void {
    const id = this.arrastrado();
    if (!id) return;
    e.preventDefault();
    this.modulos.mover(id, i);
    this.alTerminar();
  }

  protected alTerminar(): void {
    this.arrastrado.set(null);
    this.destino.set(null);
  }

  /** Alternativa al arrastre: flechas sobre el botón de mover. */
  protected moverConTeclado(e: KeyboardEvent, id: ModuloId, i: number): void {
    const paso = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : 0;
    if (!paso) return;
    e.preventDefault();
    this.modulos.mover(id, i + paso);
    const boton = e.currentTarget as HTMLElement;
    // El foco sigue al módulo en su nueva posición
    queueMicrotask(() =>
      setTimeout(() =>
        document.querySelector<HTMLElement>(`[data-mod="${id}"] .ds-chip-btn--mover`)?.focus() ?? boton.focus(),
      ),
    );
  }
}
