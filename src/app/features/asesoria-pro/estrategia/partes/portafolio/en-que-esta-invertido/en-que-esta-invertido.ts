import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { FichasDe } from '../../../logica/estrategia/datos';
import {
  composicionCliente,
  DIMENSIONES,
  type DimensionComposicion,
} from '../../../logica/portafolios/composicion-cliente';
import {
  ayudaEnQueEstaInvertido,
  ERROR_EN_QUE_ESTA_INVERTIDO,
  idsComposicion,
  SIN_FICHAS_GUARDADAS,
  sinComposicion,
  TITULO_EN_QUE_ESTA_INVERTIDO,
  type ContratoInvertido,
} from '../../../logica/portafolios/en-que-esta-invertido';
import { Aviso } from '../../../piezas/aviso/aviso';
import { Seccion } from '../../../piezas/seccion/seccion';
import { Composicion } from './composicion/composicion';

/**
 * «En qué está invertido» (EnQueEstaInvertido de Monitor en Wealth Navigator): el saldo de los contratos marcados
 * repartido según la ficha técnica guardada de cada portafolio (o su informe mensual), por clase de activo, clases
 * agrupadas, calidad crediticia, Colombia o exterior y moneda, o por portafolio (esta no necesita las fichas). En el
 * DesignLab las fichas llegan ya guardadas: no hay «Consultando…».
 */
@Component({
  selector: 'nc-es-en-que-esta-invertido',
  imports: [Seccion, Aviso, Composicion],
  templateUrl: './en-que-esta-invertido.html',
  styleUrl: './en-que-esta-invertido.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnQueEstaInvertido {
  /** Los contratos marcados, con el saldo de cada portafolio */
  readonly contratos = input.required<ContratoInvertido[]>();
  /** Las fichas guardadas de sus portafolios (DatosEstrategia.fichas) */
  readonly fichas = input.required<FichasDe>();
  /** Fecha del saldo con que se pondera */
  readonly saldoAl = input<string | null>(null);
  /** Con un solo contrato: su objetivo o su número, para el título «En qué está invertido tu contrato X» */
  readonly nombreContrato = input<string | null>(null);

  protected readonly titulo = computed(() => {
    const n = this.nombreContrato();
    return n ? `${TITULO_EN_QUE_ESTA_INVERTIDO} tu contrato ${n}` : TITULO_EN_QUE_ESTA_INVERTIDO;
  });
  protected readonly dimensiones = DIMENSIONES;
  protected readonly tituloError = ERROR_EN_QUE_ESTA_INVERTIDO;
  protected readonly sinFichas = SIN_FICHAS_GUARDADAS;

  protected readonly dimension = signal<DimensionComposicion>('portafolio');
  /** La parte bajo el cursor (en la torta, la lista o la barra de un contrato) */
  protected readonly activa = signal<string | null>(null);

  /** «Por portafolio» solo usa los saldos: no depende de que haya fichas */
  protected readonly porPortafolio = computed(() => this.dimension() === 'portafolio');
  protected readonly c = computed(() =>
    composicionCliente(this.contratos(), this.fichas().analizadas, this.dimension()),
  );
  protected readonly ayuda = computed(() => ayudaEnQueEstaInvertido(this.porPortafolio()));
  protected readonly vacia = computed(() =>
    sinComposicion(
      idsComposicion(this.contratos().flatMap((x) => x.portafolios.map((p) => p.id))),
      this.c(),
      true,
    ),
  );
  protected readonly error = computed(() => this.fichas().error);

  protected elegir(d: DimensionComposicion): void {
    this.dimension.set(d);
    this.activa.set(null);
  }
}
