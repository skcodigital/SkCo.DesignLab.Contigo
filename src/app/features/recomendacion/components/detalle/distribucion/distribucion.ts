import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import type { DistribucionRp } from '../../../interfaces/recomendacion';
import {
  armarDistribucion,
  LIMITE_VISTA_PREVIA,
  visibles,
} from '../../../utils/detalle-distribucion';
import { RpDona } from '../../comunes/dona/dona';

/**
 * Caja «Distribución de la inversión» del detalle: Fondo Voluntario de Pensión (leyenda con % y la dona) y Fondo de
 * Inversión Colectiva, cada uno con sus primeros 5 y «Ver más». Al cambiar de recomendación vuelve a recortar.
 */
@Component({
  selector: 'nc-rp-distribucion',
  imports: [RpDona],
  templateUrl: './distribucion.html',
  styleUrl: './distribucion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpDistribucion {
  readonly distribucion = input.required<DistribucionRp | null>();

  protected readonly limite = LIMITE_VISTA_PREVIA;
  protected readonly datos = computed(() => armarDistribucion(this.distribucion()));

  protected readonly todosFvp = linkedSignal({
    source: this.distribucion,
    computation: () => false,
  });
  protected readonly todosFic = linkedSignal({
    source: this.distribucion,
    computation: () => false,
  });

  protected readonly fvpVisibles = computed(() => visibles(this.datos().fvp, this.todosFvp()));
  protected readonly ficVisibles = computed(() => visibles(this.datos().fic, this.todosFic()));
}
