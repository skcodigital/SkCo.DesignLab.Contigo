import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LineasNegocio } from '@features/radiografia/components/con-pac/comun/lineas-negocio/lineas-negocio';
import { RELACION_ODA } from '@features/radiografia/data/piloto.mock';
import { RELACION_FP_SP } from '@features/radiografia/data/relacion.mock';
import { RadiografiaStore } from '@features/radiografia/state/radiografia.store';

/** «Tus líneas» sin plan corporativo, vista del asesor (otro FP). */
@Component({
  selector: 'nc-rx-relacion-fp-sin-pac',
  imports: [LineasNegocio],
  template: `<nc-rx-lineas-negocio [relacion]="relacion()" sufijo="-fp-sp" />`,
  styles: ':host { display: block; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RelacionFpSinPac {
  private readonly store = inject(RadiografiaStore);
  /** Piloto, director de otra agencia: las líneas de los clientes de su agencia. */
  protected readonly relacion = computed(() => (this.store.directorOtra() ? RELACION_ODA : RELACION_FP_SP));
}
