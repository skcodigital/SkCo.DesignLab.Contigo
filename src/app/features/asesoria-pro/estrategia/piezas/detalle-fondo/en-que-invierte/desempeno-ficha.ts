import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { FichaTecnica } from '../../../interfaces/ficha-tecnica';
import {
  datosPolitica,
  datosPortafolio,
  encabezadoDesempeno,
  estrategiaCorta,
  LARGO_ESTRATEGIA,
  tablaDesempeno,
} from '../../../logica/portafolios/en-que-invierte';
import { esInforme } from '../../../logica/portafolios/ficha-tecnica';
import { fmtPesos } from '../../../logica/portafolios/formato';
import { Seccion } from '../../seccion/seccion';

/**
 * Desempeño frente al índice, política de inversión, condiciones y costos, como los publica la ficha (DesempenoFicha de
 * Monitor en Wealth Navigator)
 */
@Component({
  selector: 'nc-es-desempeno-ficha',
  imports: [Seccion],
  templateUrl: './desempeno-ficha.html',
  styleUrl: './desempeno-ficha.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DesempenoFicha {
  readonly ficha = input.required<FichaTecnica>();

  protected readonly encabezado = computed(() => encabezadoDesempeno(this.ficha()));
  protected readonly tabla = computed(() => tablaDesempeno(this.ficha()));
  protected readonly politica = computed(() => datosPolitica(this.ficha()));
  protected readonly datos = computed(() => datosPortafolio(this.ficha()));
  protected readonly informe = computed(() => esInforme(this.ficha()));
  protected readonly pesos = fmtPesos;

  /** La estrategia larga se ve completa con «Ver más» */
  protected readonly estrategiaAbierta = signal(false);
  protected readonly estrategia = computed(() => {
    const e = this.ficha().estrategia;
    return e
      ? {
          texto: estrategiaCorta(e, this.estrategiaAbierta()),
          larga: e.length > LARGO_ESTRATEGIA,
        }
      : null;
  });
}
