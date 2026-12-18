import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { NOTA_INVESTED, OBJETIVOS, PLAZOS } from '../../../../data/inversion';
import type { ObjetivoInversion, PlazoInversion } from '../../../../data/inversion';
import { TEXTOS_OFERTA_PJ } from '../../../../data/oferta-pj';
import { LEGAL_RP } from '../../../../data/textos-legales';
import type { DecisionAsistente } from '../../../../interfaces/recomendacion';
import { AsistenteStore } from '../../../../state/asistente.store';
import { composicionMezcla } from '../../../../utils/ruta';
import { RpIconoAsistente } from '../../icono/icono';
import { desplazarA } from '../desplazar';
import { RpTablaMezcla } from './tabla-mezcla';

/**
 * Paso 4 · Recomendación profesional: plazo, objetivo y mezcla sugerida (Persona Natural) u oferta de Fiduciaria
 * (Persona Jurídica), y la decisión del cliente. Fast Track se salta este paso.
 */
@Component({
  selector: 'nc-rp-paso-recomendacion',
  imports: [RpIconoAsistente, RpTablaMezcla],
  templateUrl: './recomendacion.html',
  styleUrl: './recomendacion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpPasoRecomendacion {
  protected readonly estado = inject(AsistenteStore);
  protected readonly legal = LEGAL_RP;
  protected readonly plazos = PLAZOS;
  protected readonly objetivos = OBJETIVOS;
  protected readonly notaInvested = NOTA_INVESTED;

  private readonly seccionObjetivo = viewChild<ElementRef<HTMLElement>>('seccionObjetivo');
  private readonly seccionDecision = viewChild<ElementRef<HTMLElement>>('seccionDecision');

  protected readonly composicion = computed(() => composicionMezcla(this.estado.mezcla()));
  protected readonly textoOferta = computed(() => {
    const oferta = this.estado.oferta();
    return oferta ? TEXTOS_OFERTA_PJ[oferta.texto] : '';
  });

  protected elegirPlazo(plazo: PlazoInversion): void {
    const primeraVez = !this.estado.plazo();
    this.estado.elegirPlazo(plazo);
    if (primeraVez) desplazarA(this.seccionObjetivo());
  }

  protected elegirObjetivo(objetivo: ObjetivoInversion): void {
    const primeraVez = !this.estado.objetivo();
    this.estado.elegirObjetivo(objetivo);
    if (primeraVez) desplazarA(this.seccionDecision());
  }

  protected decidir(decision: DecisionAsistente): void {
    this.estado.decidir(decision);
  }
}
