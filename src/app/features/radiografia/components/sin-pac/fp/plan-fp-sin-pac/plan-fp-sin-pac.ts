import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RadiografiaStore } from '@features/radiografia/state/radiografia.store';
import { Icono } from '@features/radiografia/components/con-pac/clientes-comun/icono/icono';

/** Plan corporativo sin PAC, vista del asesor (otro FP): la empresa aún no tiene plan; se coordina con el director. */
@Component({
  selector: 'nc-rx-plan-fp-sin-pac',
  imports: [Icono],
  template: `
    <div class="sk-alert sk-alert--info" role="note">
      <span class="sk-alert__icon" aria-hidden="true"><nc-rx-icono /></span>
      <div class="sk-alert__content">
        <p class="sk-alert__title">Esta empresa no tiene un plan corporativo con Skandia</p>
        @if (store.directorOtra()) {
          <p class="sk-alert__desc">Es una oportunidad para la empresa y sus empleados. La empresa tiene una agencia asignada que gestiona la relación: si crees que podría interesarse, escala la oportunidad con tu líder comercial.</p>
        } @else {
          <p class="sk-alert__desc">Es una oportunidad para la empresa y sus empleados. Si crees que podría interesarse, coordínalo con tu director comercial para que la empresa tenga un solo interlocutor.</p>
        }
      </div>
    </div>
  `,
  styleUrl: './plan-fp-sin-pac.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanFpSinPac {
  protected readonly store = inject(RadiografiaStore);
}
