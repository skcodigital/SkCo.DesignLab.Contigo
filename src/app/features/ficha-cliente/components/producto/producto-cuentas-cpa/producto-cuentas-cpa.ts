import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CuentaRegistrada } from '@features/ficha-cliente/interfaces/productos';

/** Pestaña Cuentas del FIC Inmobiliario Cerrado (Figma «FIC CUENTAS»): cuentas bancarias registradas en el contrato. */
@Component({
  selector: 'nc-producto-cuentas-cpa',
  templateUrl: './producto-cuentas-cpa.html',
  styleUrl: './producto-cuentas-cpa.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductoCuentasCpa {
  readonly cuentas = input.required<readonly CuentaRegistrada[]>();
}
