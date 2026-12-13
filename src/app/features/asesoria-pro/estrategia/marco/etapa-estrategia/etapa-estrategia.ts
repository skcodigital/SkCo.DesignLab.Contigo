import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { Icono } from '../../../components/icono/icono';
import { explicacionDeParte, TEXTOS_SAMI } from '../../constants/sami';
import { ParteId, PARTES_ESTRATEGIA, TEXTOS_ESTRATEGIA } from '../../constants/textos';
import { ParteAlternativas } from '../../partes/alternativas/parte-alternativas';
import { ParteCliente } from '../../partes/cliente/parte-cliente';
import { ParteConversacion } from '../../partes/conversacion/parte-conversacion';
import { ParteDecision } from '../../partes/decision/parte-decision';
import { PartePortafolio } from '../../partes/portafolio/parte-portafolio';
import { EstrategiaUiStore } from '../../state/estrategia-ui.store';
import { EstrategiaStore } from '../../state/estrategia.store';

/**
 * La tarjeta de la parte abierta (SeccionContinua de WN): antetítulo, pregunta, «Ver detalle» si la parte aporta una
 * pestaña al panel, «Pregúntale a SAMI» (solo para el asesor: no en modo presentación), el cuerpo de la parte y el pie
 * con «Atrás» y «Continuar». La Decisión pone sus propios botones.
 * Es un componente aparte para quedar dentro de `#jm-velo` y tomar la variante oscura de la etapa.
 */
@Component({
  selector: 'nc-etapa-estrategia',
  imports: [
    Icono,
    ParteCliente,
    PartePortafolio,
    ParteAlternativas,
    ParteConversacion,
    ParteDecision,
  ],
  templateUrl: './etapa-estrategia.html',
  styleUrl: './etapa-estrategia.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EtapaEstrategia {
  private readonly store = inject(EstrategiaStore);
  private readonly ui = inject(EstrategiaUiStore);

  /** Pide ir a una parte (la misma: volver arriba) */
  readonly ir = output<ParteId>();

  protected readonly textos = TEXTOS_ESTRATEGIA;
  protected readonly textosSami = TEXTOS_SAMI;
  protected readonly actual = this.store.actual;
  protected readonly presentando = this.ui.presentando;
  protected readonly parte = computed(
    () => PARTES_ESTRATEGIA.find((p) => p.id === this.actual()) ?? PARTES_ESTRATEGIA[0],
  );

  /** «Atrás» si hay anterior; «Continuar» si hay siguiente y la conversación sigue abierta */
  protected readonly pie = computed(() => {
    if (this.actual() === 'decision') return null;
    const i = PARTES_ESTRATEGIA.findIndex((p) => p.id === this.actual());
    const anterior = PARTES_ESTRATEGIA[i - 1]?.id ?? null;
    const siguiente = this.store.soloLectura() ? null : (PARTES_ESTRATEGIA[i + 1]?.id ?? null);
    return anterior || siguiente ? { anterior, siguiente } : null;
  });

  protected abrirDetalle(): void {
    this.ui.abrirDetalle('mercado');
  }

  /** SAMI explica la parte en su panel (qué responde y qué cubre) y, si estaba recogido, se abre */
  protected preguntarSami(): void {
    this.store.publicarSami(explicacionDeParte(this.parte()));
    this.ui.abrirSami();
  }
}
