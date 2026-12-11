import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { FichaTecnica } from '../../../interfaces/ficha-tecnica';
import type { AnalisisFicha } from '../../../logica/portafolios/analisis-ficha';
import {
  COMPOSICION_POR_INDICADOR,
  indiceReferencia,
  pctFicha,
  seccionesComposicion,
} from '../../../logica/portafolios/en-que-invierte';
import { Seccion } from '../../seccion/seccion';
import { BarraComposicion, ListaFicha } from './piezas-ficha';

/**
 * En qué está invertido (ComposicionFicha de Monitor en Wealth Navigator): las clases de activo agrupadas, la calidad
 * crediticia, dónde están los emisores y, si el documento es el informe mensual, la moneda y los indicadores; al final
 * el índice de referencia. Cada lista del documento va plegada.
 */
@Component({
  selector: 'nc-es-composicion-ficha',
  imports: [Seccion, BarraComposicion, ListaFicha],
  templateUrl: './composicion-ficha.html',
  styleUrl: './composicion-ficha.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComposicionFicha {
  readonly ficha = input.required<FichaTecnica>();
  readonly analisis = input.required<AnalisisFicha>();

  protected readonly secciones = computed(() =>
    seccionesComposicion(this.ficha(), this.analisis()),
  );
  protected readonly indicadores = computed(() => {
    const i = this.ficha().indicadores;
    return i && i.length ? i : null;
  });
  protected readonly indice = computed(() => indiceReferencia(this.ficha()));
  protected readonly porIndicador = COMPOSICION_POR_INDICADOR;
  protected readonly pct = pctFicha;

  /** Las listas abiertas, por sección */
  protected readonly abiertas = signal<ReadonlySet<string>>(new Set());

  protected alternar(id: string): void {
    const s = new Set(this.abiertas());
    if (s.has(id)) s.delete(id);
    else s.add(id);
    this.abiertas.set(s);
  }
}
