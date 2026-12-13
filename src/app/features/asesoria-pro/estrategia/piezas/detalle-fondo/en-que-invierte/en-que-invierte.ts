import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { analizarFicha } from '../../../logica/portafolios/analisis-ficha';
import {
  fuenteGuardada,
  nombreFicha,
  notaFuente,
  PARTES_NO_LEIDAS,
  SIN_FICHA_NI_INFORME,
  subtituloFicha,
} from '../../../logica/portafolios/en-que-invierte';
import { DatosEstrategia } from '../../../state/datos-estrategia';
import { Aviso } from '../../aviso/aviso';
import { ComposicionFicha } from './composicion-ficha';
import { DesempenoFicha } from './desempeno-ficha';
import { ClavesFicha } from './piezas-ficha';
import { PrincipalesFicha } from './principales-ficha';

/** El portafolio del que se muestra la ficha */
export interface PortafolioFicha {
  id: string;
  nombre: string;
  producto: string | null;
}

/**
 * Pestaña «En qué invierte» del detalle de un portafolio (EnQueInvierte de Monitor en Wealth Navigator): su composición,
 * calidad, concentración y desempeño con unas claves para la conversación. En el DesignLab solo existe la ficha guardada
 * (la ficha técnica o, si no tiene, el informe mensual que un administrador lee una vez al mes): no hay registro
 * documental ni lector de PDF, así que los botones para abrir el PDF no se portan.
 */
@Component({
  selector: 'nc-es-en-que-invierte',
  imports: [Aviso, ClavesFicha, ComposicionFicha, PrincipalesFicha, DesempenoFicha],
  template: `
    @if (lectura(); as l) {
      <div class="eq-cab">
        <p class="eq-nombre">{{ l.nombre }}</p>
        <p class="eq-sub">{{ l.subtitulo }}</p>
      </div>
      <nc-es-claves-ficha [claves]="l.analisis.claves" />
      <nc-es-composicion-ficha [ficha]="l.ficha" [analisis]="l.analisis" />
      <nc-es-principales-ficha [ficha]="l.ficha" [analisis]="l.analisis" />
      <nc-es-desempeno-ficha [ficha]="l.ficha" />
      @if (l.ficha.avisos.length) {
        <nc-es-aviso [titulo]="noLeidas" [texto]="l.ficha.avisos.join(' ')" />
      }
      <p class="eq-nota">{{ l.nota }}</p>
    } @else {
      <nc-es-aviso [nota]="true" [titulo]="sinFicha.titulo" [texto]="sinFicha.texto" />
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-width: 0;
    }
    .eq-nombre {
      margin: 0;
      font-family: var(--sk-font-heading);
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      color: var(--foreground);
    }
    .eq-sub {
      margin: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--muted-foreground);
    }
    .eq-nota {
      margin: 0;
      font-size: 12px;
      line-height: 16px;
      color: var(--muted-foreground);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnQueInvierte {
  private readonly datos = inject(DatosEstrategia);

  readonly portafolio = input.required<PortafolioFicha>();

  protected readonly sinFicha = SIN_FICHA_NI_INFORME;
  protected readonly noLeidas = PARTES_NO_LEIDAS;

  /** La ficha guardada del portafolio, leída (la consulta del almacén de fichas de Wealth Navigator) */
  protected readonly lectura = computed(() => {
    const p = this.portafolio();
    const guardada = this.datos.fichaGuardada(p.id);
    if (!guardada) return null;
    const ficha = guardada.ficha;
    return {
      ficha,
      analisis: analizarFicha(ficha),
      nombre: nombreFicha(ficha, p.nombre),
      subtitulo: subtituloFicha(ficha, ficha.corte),
      nota: notaFuente(ficha, fuenteGuardada(guardada)),
    };
  });
}
