import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DefVentana, VENTANAS } from '../../../logica/portafolios/calculos';
import {
  aniosTabla,
  celdasAnios,
  celdaVentana,
  COMPARADO_CON,
  FilaTabla,
  METRICAS_VENTANA,
  MetricaVentana,
  NOTA_ANIOS,
  notasTablaVentanas,
  primeraComparacion,
  SIN_ANIOS,
  TITULO_TABLA_VENTANAS,
} from '../../../logica/portafolios/tabla-ventanas';
import { Ventana } from '../../../logica/portafolios/ventana';
import { ChipPeriodo } from '../../chip-periodo/chip-periodo';

/**
 * «Cómo le fue en cada ventana» (TablaComparativa de TablaVentanas en Wealth Navigator): varias series una bajo otra en
 * 30, 90, 180 días, el año corrido y el año. Se lee un dato a la vez (variación, su equivalente anual, días al alza,
 * máxima caída o por año), con su explicación.
 */
@Component({
  selector: 'nc-es-tabla-comparativa',
  imports: [ChipPeriodo],
  templateUrl: './tabla-comparativa.html',
  styleUrl: './tabla-comparativa.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TablaComparativa {
  readonly filas = input.required<FilaTabla[]>();
  readonly titulo = input.required<string>();
  readonly que = input.required<string>();
  /** Hasta qué dato se cuentan las ventanas: va en el chip junto al título */
  readonly ventana = input.required<Ventana>();
  /** Las ventanas de las filas, en el mismo orden */
  readonly ventanas = input<readonly DefVentana[]>(VENTANAS);

  protected readonly textos = {
    titulo: TITULO_TABLA_VENTANAS,
    comparado: COMPARADO_CON,
    sinAnios: SIN_ANIOS,
    notaAnios: NOTA_ANIOS,
  };
  protected readonly metricas = METRICAS_VENTANA;
  protected readonly metrica = signal<MetricaVentana>('variacion');

  protected readonly ayuda = computed(() => {
    const m = this.metrica();
    return (METRICAS_VENTANA.find((x) => x.id === m) ?? METRICAS_VENTANA[0]!).ayuda(this.que());
  });
  protected readonly primera = computed(() => primeraComparacion(this.filas()));
  protected readonly anios = computed(() => aniosTabla(this.filas()));

  /** Las filas con sus celdas en la métrica elegida */
  protected readonly filasVentanas = computed(() => {
    const m = this.metrica();
    const ventanas = this.ventanas();
    return this.filas().map((f) => ({
      f,
      celdas: ventanas.map((v, i) => ({ id: v.id, c: celdaVentana(f.stats[i] ?? null, m) })),
    }));
  });

  protected readonly filasAnios = computed(() => {
    const anios = this.anios();
    return this.filas().map((f) => ({ f, celdas: celdasAnios(f, anios) }));
  });

  protected readonly notas = computed(() =>
    notasTablaVentanas(this.filas(), this.metrica()).join(' '),
  );
}
