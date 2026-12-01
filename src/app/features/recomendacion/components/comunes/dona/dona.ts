import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { opcionesDona, PorcionDona } from '../../../utils/detalle-distribucion';
import { EChartsType, iniciarDona } from '../../../utils/detalle-echarts';

/**
 * Dona de la distribución del FVP (`#donutChart`, 200 × 200). Como producción, la gráfica se vuelve a crear cada vez
 * que cambian las porciones (otra recomendación seleccionada), así que la animación de entrada se repite.
 */
@Component({
  selector: 'nc-rp-dona',
  template: '',
  styles: ':host { display: block; width: 200px; height: 200px; flex-shrink: 0; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpDona {
  readonly porciones = input.required<readonly PorcionDona[]>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly opciones = computed(() => opcionesDona(this.porciones()));
  private grafica: EChartsType | null = null;

  constructor() {
    afterRenderEffect(() => {
      const opciones = this.opciones();
      this.grafica?.dispose();
      this.grafica = iniciarDona(this.host.nativeElement);
      this.grafica.setOption(opciones);
    });
    inject(DestroyRef).onDestroy(() => this.grafica?.dispose());
  }
}
