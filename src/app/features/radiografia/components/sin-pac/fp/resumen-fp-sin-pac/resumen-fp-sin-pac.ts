import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ResumenPanel } from '@features/radiografia/components/con-pac/comun/resumen-panel/resumen-panel';
import { KPIS_RESUMEN_ODA, PRODUCTOS_BLOQUEADOS_PILOTO } from '@features/radiografia/data/piloto.mock';
import { KPIS_RESUMEN_FP_SP, PRODUCTOS_BLOQUEADOS_SP } from '@features/radiografia/data/resumen.mock';
import { RadiografiaStore } from '@features/radiografia/state/radiografia.store';

/** Resumen sin plan corporativo, vista del asesor (otro FP): sus clientes y los productos de la empresa bloqueados. */
@Component({
  selector: 'nc-rx-resumen-fp-sin-pac',
  imports: [ResumenPanel],
  template: `<nc-rx-resumen-panel [kpis]="kpis()" [productos]="productos()" idProductos="products-fp-sp" sufijo="-fp-sp" [avisoBloqueo]="aviso()" />`,
  styles: ':host { display: block; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumenFpSinPac {
  private readonly store = inject(RadiografiaStore);
  /** Piloto, director de otra agencia: los indicadores son los de los clientes de su agencia. */
  protected readonly kpis = computed(() => (this.store.directorOtra() ? KPIS_RESUMEN_ODA : KPIS_RESUMEN_FP_SP));
  /** Piloto: sin el nombre de la agencia asignada. */
  protected readonly productos = computed(() => (this.store.piloto() ? PRODUCTOS_BLOQUEADOS_PILOTO : PRODUCTOS_BLOQUEADOS_SP));
  /** En el piloto, el producto de la empresa lo atiende la agencia asignada. */
  protected readonly aviso = computed(() =>
    this.store.directorOtra()
      ? 'Este producto lo atiende la agencia asignada: ves que la empresa lo tiene, pero no su saldo ni su detalle.'
      : this.store.piloto()
        ? 'Este producto lo atiende la agencia asignada: puedes ver que la empresa lo tiene, pero no ingresar a él ni ver su saldo.'
        : 'Este producto lo atiende otro asesor: puedes ver que la empresa lo tiene, pero no ingresar a él ni ver su saldo.',
  );
}
