import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DatosEstrategia } from '../../../state/datos-estrategia';
import { EstrategiaStore } from '../../../state/estrategia.store';
import { TITULO_MERCADO_PORTAFOLIO } from '../../../logica/estrategia/parte-portafolio';
import { Seccion } from '../../../piezas/seccion/seccion';
import { MercadoRelacionado } from '../mercado/mercado-relacionado';

/**
 * La pestaña Mercado del panel de detalle (PestanaMercado de WN): todos los indicadores de la barra de mercados, cada
 * uno una sola vez: los relacionados con la exposición agrupados arriba y el resto debajo como referencia.
 */
@Component({
  selector: 'nc-pestana-mercado',
  imports: [Seccion, MercadoRelacionado],
  // Nada se pierde y nada se repite: arriba «El mercado que lo toca» (grupos con el anillo del % y la razón) y debajo
  // solo los indicadores que no se relacionan con su portafolio
  template: `
    <nc-es-seccion [titulo]="titulo" [ayuda]="ayuda">
      <nc-es-mercado-relacionado [exposicion]="exposicion()" />
    </nc-es-seccion>
    <nc-es-seccion [titulo]="tituloTodos" [ayuda]="ayudaTodos">
      <nc-es-mercado-relacionado [exposicion]="exposicion()" [soloOtros]="true" />
    </nc-es-seccion>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-width: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PestanaMercado {
  private readonly datos = inject(DatosEstrategia);
  private readonly store = inject(EstrategiaStore);

  protected readonly titulo = TITULO_MERCADO_PORTAFOLIO;
  protected readonly ayuda =
    'Indicadores relacionados con la exposición de los contratos marcados (desde el 5 % de una clase de activo o moneda), con su variación a 1, 3, 6 y 12 meses.';
  protected readonly tituloTodos = 'Otros indicadores del mercado';
  protected readonly ayudaTodos =
    'Los indicadores que no se relacionan con su portafolio, como referencia, con su variación a 1, 3, 6 y 12 meses.';

  protected readonly exposicion = computed(() => {
    const contratos =
      this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? []).contratos ?? [];
    return this.datos.diagnostico(contratos).exposicion;
  });
}
