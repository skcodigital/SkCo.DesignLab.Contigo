import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { PlanEmpresa, Vista } from '@features/radiografia/interfaces/radiografia';

/** Vistas del selector («Ver como»). Sin plan corporativo no hay FP Asignado. */
type RolPiloto = 'director' | 'oda' | 'fp';

/** Roles del piloto sin plan (no hay FP Asignado porque no hay plan). */
const VISTAS_PILOTO: readonly { readonly rol: RolPiloto; readonly nombre: string }[] = [
  { rol: 'director', nombre: 'Director, socio o agencia asignada' },
  { rol: 'oda', nombre: 'Director, socio o otra agencia' },
  { rol: 'fp', nombre: 'Asesor' },
];

const VISTAS: readonly { readonly id: Vista; readonly nombre: string }[] = [
  { id: 'director', nombre: 'Director comercial' },
  { id: 'dueno', nombre: 'FP Asignado' },
  { id: 'fp', nombre: 'Asesor (otro FP)' },
];

/**
 * Control del prototipo (no es parte del diseño de Contigo): cambia entre empresa con / sin plan corporativo
 * (o el piloto sin plan con agencia asignada) y la vista por rol. Como en el prototipo HTML, flota abajo al centro (encima de «Escritorio / Móvil»).
 * Escribe `?plan` y `?rol` en la URL; la página los lee y configura el store.
 */
@Component({
  selector: 'nc-rx-selector-vista',
  template: `
    <div class="vs" role="group" aria-label="Variantes del prototipo">
      <span class="vs-label" id="vs-empresa">Empresa</span>
      <div class="vs-grupo" role="radiogroup" aria-labelledby="vs-empresa">
        <button type="button" role="radio" [attr.aria-checked]="plan() === 'con'" (click)="ir('con', vista(), false)">Con plan corporativo</button>
        <button type="button" role="radio" [attr.aria-checked]="plan() === 'sin' && !piloto()" (click)="ir('sin', vista() === 'dueno' ? 'director' : vista(), false)">Sin plan corporativo</button>
        <button type="button" role="radio" [attr.aria-checked]="piloto()" (click)="ir('sin', vista() === 'dueno' ? 'director' : vista(), true)">Piloto sin plan</button>
      </div>
      <span class="vs-sep" aria-hidden="true"></span>
      <span class="vs-label" id="vs-rol">Ver como</span>
      <div class="vs-grupo" role="radiogroup" aria-labelledby="vs-rol">
        @if (piloto()) {
          <!-- Piloto: la vista depende de si la agencia es la asignada -->
          @for (v of vistasPiloto; track v.rol) {
            <button type="button" role="radio" [attr.aria-checked]="rolPiloto() === v.rol" (click)="irPiloto(v.rol)">{{ v.nombre }}</button>
          }
        } @else {
        @for (v of vistas; track v.id) {
          <!-- Sin plan corporativo no hay FP Asignado -->
          @if (plan() === 'con' || v.id !== 'dueno') {
            <button type="button" role="radio" [attr.aria-checked]="vista() === v.id" (click)="ir(plan(), v.id, piloto())">{{ v.nombre }}</button>
          }
        }
        }
      </div>
    </div>
  `,
  styleUrl: './selector-vista.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectorVista {
  readonly plan = input.required<PlanEmpresa>();
  readonly vista = input.required<Vista>();
  /** Piloto sin plan con la regla de agencia asignada. */
  readonly piloto = input(false);
  /** Piloto: director de otra agencia (vista de asesor con los clientes de su agencia). */
  readonly directorOtra = input(false);

  private readonly router = inject(Router);
  protected readonly vistas = VISTAS;
  protected readonly vistasPiloto = VISTAS_PILOTO;
  protected readonly rolPiloto = computed<RolPiloto>(() =>
    this.vista() === 'director' ? 'director' : this.directorOtra() ? 'oda' : 'fp',
  );

  /** Piloto: cambia de rol (director de la agencia asignada, de otra agencia o asesor). */
  protected irPiloto(rol: RolPiloto): void {
    if (rol === this.rolPiloto()) return;
    void this.router.navigate([], { queryParams: { rol: rol === 'director' ? null : rol, tab: null }, queryParamsHandling: 'merge' });
  }

  /** Cambia la variante desde Resumen (cada vista tiene sus propias pestañas). */
  protected ir(plan: PlanEmpresa, vista: Vista, piloto: boolean): void {
    if (plan === this.plan() && vista === this.vista() && piloto === this.piloto()) return;
    void this.router.navigate([], {
      queryParams: { plan: plan === 'sin' ? 'sin' : null, piloto: piloto ? 'si' : null, rol: vista === 'director' ? null : vista, tab: null },
      queryParamsHandling: 'merge',
    });
  }
}
