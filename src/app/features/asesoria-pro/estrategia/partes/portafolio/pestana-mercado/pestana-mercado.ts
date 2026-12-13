import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DatosEstrategia } from '../../../state/datos-estrategia';
import { EstrategiaStore } from '../../../state/estrategia.store';
import { MercadoRelacionado } from '../mercado/mercado-relacionado';

/**
 * La pestaña Mercado del panel de detalle (PestanaMercado de WN): todos los indicadores de la barra de mercados, con
 * los que se relacionan con la exposición de los contratos marcados señalados «Su exposición».
 */
@Component({
  selector: 'nc-pestana-mercado',
  imports: [MercadoRelacionado],
  template: `<nc-es-mercado-relacionado [exposicion]="exposicion()" [completo]="true" />`,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PestanaMercado {
  private readonly store = inject(EstrategiaStore);
  private readonly datos = inject(DatosEstrategia);

  protected readonly exposicion = computed(() => {
    const contratos =
      this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? [])
        .contratos ?? [];
    return this.datos.diagnostico(contratos).exposicion;
  });
}
