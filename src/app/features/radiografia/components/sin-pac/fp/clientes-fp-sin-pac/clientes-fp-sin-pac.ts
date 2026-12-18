import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BarrasEdad } from '@features/radiografia/components/con-pac/clientes-comun/barras-edad/barras-edad';
import { DonaSegmentos } from '@features/radiografia/components/con-pac/clientes-comun/dona-segmentos/dona-segmentos';
import { Icono } from '@features/radiografia/components/con-pac/clientes-comun/icono/icono';
import { ParesClientes } from '@features/radiografia/components/con-pac/clientes-comun/pares-clientes/pares-clientes';
import { ProductosCliente } from '@features/radiografia/components/con-pac/clientes-comun/productos-cliente/productos-cliente';
import { TEXTOS_CLIENTES } from '@features/radiografia/constants/textos-clientes';
import {
  EDAD_FP_SP,
  EVOLUCION_FP_SP,
  PRODUCTOS_FP_SP,
  SEGMENTOS_FP_SP,
  TOTAL_FP_SP,
} from '@features/radiografia/data/sin-pac.mock';
import { EDAD_ODA, EVOLUCION_ODA, PRODUCTOS_ODA, SEGMENTOS_ODA, TOTAL_ODA } from '@features/radiografia/data/piloto.mock';
import { RadiografiaStore } from '@features/radiografia/state/radiografia.store';

/** «Tus clientes» sin plan corporativo, vista del asesor (otro FP): sus 2 clientes en Empresa XYZ. */
@Component({
  selector: 'nc-rx-clientes-fp-sin-pac',
  imports: [ParesClientes, ProductosCliente, DonaSegmentos, BarrasEdad, Icono],
  templateUrl: './clientes-fp-sin-pac.html',
  styleUrl: '../../../con-pac/fp/clientes-fp/clientes-fp.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientesFpSinPac {
  protected readonly store = inject(RadiografiaStore);
  /** Piloto, director de otra agencia: los 4 clientes de su agencia; si no, los 2 clientes del asesor. */
  protected readonly d = computed(() =>
    this.store.directorOtra()
      ? {
          agencia: true,
          evolucion: EVOLUCION_ODA,
          productos: PRODUCTOS_ODA,
          segmentos: SEGMENTOS_ODA,
          edad: EDAD_ODA,
          total: TOTAL_ODA,
          titulo: 'Evolución de los clientes de tu agencia',
          acumulado: 'Acumulado: 3 nuevos, 1 perdido, neto +2. * 2026 hasta octubre.',
          pct2: '25,0%',
          base: '4 clientes de tu agencia',
          etiqueta: '1 producto 75%, 2 productos 25%.',
        }
      : {
          agencia: false,
          evolucion: EVOLUCION_FP_SP,
          productos: PRODUCTOS_FP_SP,
          segmentos: SEGMENTOS_FP_SP,
          edad: EDAD_FP_SP,
          total: TOTAL_FP_SP,
          titulo: 'Evolución de tus clientes en la empresa',
          acumulado: 'Acumulado: 2 nuevos, 0 perdidos, neto +2. * 2026 hasta octubre.',
          pct2: '50,0%',
          base: '2 clientes en la empresa',
          etiqueta: '1 producto 50%, 2 productos 50%.',
        },
  );
  protected readonly aria1p = TEXTOS_CLIENTES.aria1p.fp;
}
