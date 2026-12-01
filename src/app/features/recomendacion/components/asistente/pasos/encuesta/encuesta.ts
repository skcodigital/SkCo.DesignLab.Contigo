import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild,
  viewChildren,
} from '@angular/core';
import { LEGAL_RP } from '../../../../data/textos-legales';
import { AsistenteStore } from '../../../../state/asistente.store';
import { letraOpcion, textoSinNumero } from '../../../../utils/encuesta';
import { RpIconoAsistente } from '../../icono/icono';
import { desplazarA } from '../desplazar';

/** Paso 2 · Encuesta de perfil de riesgo: al responder todas se calcula el perfil */
@Component({
  selector: 'nc-rp-paso-encuesta',
  imports: [RpIconoAsistente],
  templateUrl: './encuesta.html',
  styleUrl: './encuesta.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpPasoEncuesta {
  protected readonly estado = inject(AsistenteStore);
  protected readonly legal = LEGAL_RP;
  protected readonly textoSinNumero = textoSinNumero;
  protected readonly letra = letraOpcion;

  private readonly tarjetas = viewChildren<ElementRef<HTMLElement>>('tarjeta');
  private readonly progreso = viewChild<ElementRef<HTMLElement>>('progreso');

  protected readonly respondidas = computed(
    () => this.estado.preguntas().filter((p) => this.estado.respuestas()[p.id] != null).length,
  );
  protected readonly avance = computed(() => {
    const total = this.estado.preguntas().length;
    return total ? (this.respondidas() / total) * 100 : 0;
  });

  protected respondida(id: string): boolean {
    return this.estado.respuestas()[id] != null;
  }

  /** Fondo y mensaje en rojo solo tras intentar avanzar */
  protected invalida(id: string): boolean {
    return this.estado.intentoContinuar() && !this.respondida(id);
  }

  /** Al responder por primera vez, lleva a la siguiente pregunta (o al resumen si era la última) */
  protected elegir(indice: number, id: string, codigo: string): void {
    const primeraVez = !this.respondida(id);
    this.estado.responder(id, codigo);
    if (primeraVez) desplazarA(this.tarjetas()[indice + 1] ?? this.progreso());
  }
}
