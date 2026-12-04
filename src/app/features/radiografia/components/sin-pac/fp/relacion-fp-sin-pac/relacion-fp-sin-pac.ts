import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LineasNegocio } from '@features/radiografia/components/con-pac/comun/lineas-negocio/lineas-negocio';
import { RELACION_FP_SP } from '@features/radiografia/data/relacion.mock';

/** «Tus líneas» sin plan corporativo, vista del asesor (otro FP). */
@Component({
  selector: 'nc-rx-relacion-fp-sin-pac',
  imports: [LineasNegocio],
  template: `<nc-rx-lineas-negocio [relacion]="relacion" sufijo="-fp-sp" />`,
  styles: ':host { display: block; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RelacionFpSinPac {
  protected readonly relacion = RELACION_FP_SP;
}
