import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Icono } from '../../../components/icono/icono';
import { ETIQUETA_NATURALEZA, TEXTOS_SAMI } from '../../constants/sami';
import { MensajeSami } from '../../state/estrategia.store';

/**
 * SAMI recogido (SamiRail del laboratorio de Lovable): un riel angosto que sigue acompañando la conversación. El avatar
 * se ilumina cuando SAMI tiene algo nuevo y el mensaje se asoma unos segundos al lado del riel, sin tapar la parte.
 */
@Component({
  selector: 'nc-sami-riel',
  imports: [Icono],
  templateUrl: './sami-riel.html',
  styleUrl: './sami-riel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SamiRiel {
  /** Mensajes de SAMI que llegaron mientras estaba recogido */
  readonly nuevos = input(0);
  /** Último mensaje nuevo, para asomarlo junto al riel */
  readonly asomo = input<MensajeSami | null>(null);
  /** SAMI está preparando mensajes */
  readonly escribiendo = input(false);

  readonly desplegar = output<void>();
  readonly descartar = output<void>();

  protected readonly textos = TEXTOS_SAMI;
  protected readonly etiquetas = ETIQUETA_NATURALEZA;
  protected readonly activo = computed(() => this.nuevos() > 0 || this.escribiendo());
  protected readonly etiquetaAvatar = computed(() =>
    this.nuevos() > 0 ? TEXTOS_SAMI.mostrarNuevos(this.nuevos()) : TEXTOS_SAMI.mostrar,
  );
  protected readonly insignia = computed(() => (this.nuevos() > 9 ? '9+' : String(this.nuevos())));
}
