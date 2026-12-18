// El periodo elegido en la gráfica de «Cómo le fue» (paso 2). Lo comparte con el reporte de la composición actual,
// que toma las mismas fechas.
import { Injectable, signal } from '@angular/core';
import { PERIODO_INICIAL_COMO_LE_FUE, PeriodoComoLeFue } from '../logica/estrategia/como-le-fue';

@Injectable({ providedIn: 'root' })
export class PeriodoPortafolio {
  readonly periodo = signal<PeriodoComoLeFue>(PERIODO_INICIAL_COMO_LE_FUE);
}
