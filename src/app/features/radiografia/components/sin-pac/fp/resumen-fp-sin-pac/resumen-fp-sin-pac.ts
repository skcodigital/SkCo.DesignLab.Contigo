import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ResumenPanel } from '@features/radiografia/components/con-pac/comun/resumen-panel/resumen-panel';
import { KPIS_RESUMEN_FP_SP, PRODUCTOS_BLOQUEADOS_SP } from '@features/radiografia/data/resumen.mock';

/** Resumen sin plan corporativo, vista del asesor (otro FP): sus clientes y los productos de la empresa bloqueados. */
@Component({
  selector: 'nc-rx-resumen-fp-sin-pac',
  imports: [ResumenPanel],
  template: `<nc-rx-resumen-panel [kpis]="kpis" [productos]="productos" idProductos="products-fp-sp" sufijo="-fp-sp" [avisoBloqueo]="aviso" />`,
  styles: ':host { display: block; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumenFpSinPac {
  protected readonly kpis = KPIS_RESUMEN_FP_SP;
  protected readonly productos = PRODUCTOS_BLOQUEADOS_SP;
  protected readonly aviso = 'Este producto lo atiende otro asesor: puedes ver que la empresa lo tiene, pero no ingresar a él ni ver su saldo.';
}
