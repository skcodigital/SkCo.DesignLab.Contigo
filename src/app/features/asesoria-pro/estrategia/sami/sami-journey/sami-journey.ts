import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { GUION_SAMI, RespuestaRapidaSami, TEXTOS_SAMI } from '../../constants/sami';
import { TEXTOS_ESTRATEGIA } from '../../constants/textos';
import { CLIENTE_ESTRATEGIA } from '../../data';
import { EstrategiaUiStore } from '../../state/estrategia-ui.store';
import { EstrategiaStore } from '../../state/estrategia.store';
import { SamiPanel } from '../sami-panel/sami-panel';
import { SamiRiel } from '../sami-riel/sami-riel';

/** Segundos que se asoma un mensaje nuevo junto al riel */
export const ASOMO_MS = 7000;

/**
 * SAMI en el journey (JourneyChat del laboratorio de Lovable): el chat con el hilo de la conversación o, recogido, el
 * riel. Mientras está recogido cuenta los mensajes nuevos de SAMI y asoma el último unos segundos. Alt+S lo recoge o
 * lo despliega.
 */
@Component({
  selector: 'nc-sami-journey',
  imports: [SamiPanel, SamiRiel],
  templateUrl: './sami-journey.html',
  styles: ':host{display:block;height:100%}',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nc-sami-journey',
    '(document:keydown)': 'atajo($event)',
  },
})
export class SamiJourney {
  private readonly store = inject(EstrategiaStore);
  protected readonly ui = inject(EstrategiaUiStore);

  protected readonly journey = TEXTOS_ESTRATEGIA.titulo;
  protected readonly cliente = CLIENTE_ESTRATEGIA.nombre;
  protected readonly documento = `${CLIENTE_ESTRATEGIA.tipoDocumento}: ${CLIENTE_ESTRATEGIA.numeroDocumento}`;

  protected readonly mensajes = this.store.mensajes;
  protected readonly soloLectura = this.store.soloLectura;
  protected readonly escribiendo = this.ui.samiEscribiendo;
  protected readonly recogido = computed(() => !this.ui.chatAbierto());
  protected readonly etiquetaRecoger = computed(() =>
    this.ui.escritorio() ? null : TEXTOS_SAMI.verEtapa,
  );
  protected readonly respuestasRapidas = computed(() =>
    this.soloLectura() ? [] : GUION_SAMI[this.store.actual()].respuestasRapidas,
  );

  private readonly deSami = computed(() => this.mensajes().filter((m) => m.rol === 'sami'));
  private readonly ultimo = computed(() => this.deSami().at(-1) ?? null);
  private readonly ultimoId = computed(() => this.ultimo()?.id ?? 0);
  /**
   * Último mensaje de SAMI que el asesor tuvo a la vista: lo que ya estaba al abrir no cuenta como nuevo. Si la
   * conversación cambia con el journey abierto (otro caso del prototipo, empezar de nuevo), su hilo es todo nuevo.
   */
  private readonly visto = linkedSignal<string | null, number>({
    source: () => this.store.mision()?.id ?? null,
    computation: (_, antes) => (antes ? 0 : untracked(() => this.ultimoId())),
  });
  /** El mensaje que se asoma junto al riel */
  protected readonly asomoId = signal<number | null>(null);

  protected readonly nuevos = computed(() =>
    this.recogido() ? this.deSami().filter((m) => m.id > this.visto()).length : 0,
  );
  protected readonly asomo = computed(() => {
    const u = this.ultimo();
    return u && this.asomoId() === u.id ? u : null;
  });

  constructor() {
    // A la vista, todo queda visto (y nada se asoma)
    effect(() => {
      if (this.recogido()) return;
      this.visto.set(this.ultimoId());
      this.asomoId.set(null);
    });
    // Mensaje nuevo con SAMI recogido: se asoma unos segundos
    effect((onCleanup) => {
      const id = this.ultimoId();
      if (!this.recogido() || id <= this.visto()) return;
      this.asomoId.set(id);
      const t = setTimeout(() => this.asomoId.set(null), ASOMO_MS);
      onCleanup(() => clearTimeout(t));
    });
  }

  protected atajo(e: KeyboardEvent): void {
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyS') {
      e.preventDefault();
      this.ui.alternarSami();
    }
  }

  protected enviar(texto: string): void {
    this.store.enviarTexto(texto);
  }

  protected rapida(r: RespuestaRapidaSami): void {
    this.store.respuestaRapida(r);
  }
}
