import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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
  protected readonly evolucion = EVOLUCION_FP_SP;
  protected readonly productos = PRODUCTOS_FP_SP;
  protected readonly segmentos = SEGMENTOS_FP_SP;
  protected readonly edad = EDAD_FP_SP;
  protected readonly total = TOTAL_FP_SP;
  protected readonly aria1p = TEXTOS_CLIENTES.aria1p.fp;
}
