import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Icono } from '../../../components/icono/icono';
import { ETIQUETA_NATURALEZA, RespuestaRapidaSami, TEXTOS_SAMI } from '../../constants/sami';
import { MensajeSami } from '../../state/estrategia.store';

/**
 * El chat de SAMI en el journey (SamiChatPanel del laboratorio de Lovable): cabecera con SAMI, el journey y el cliente;
 * el hilo con la etiqueta de cada mensaje de SAMI (dato o interpretación); las respuestas rápidas de la parte abierta en
 * una fila deslizable y el campo para escribirle. Con la conversación cerrada solo se ve el hilo.
 */
@Component({
  selector: 'nc-sami-panel',
  imports: [Icono],
  templateUrl: './sami-panel.html',
  styleUrl: './sami-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SamiPanel {
  readonly journey = input.required<string>();
  readonly cliente = input.required<string>();
  /** Ej. «CC: 111111111» */
  readonly documento = input<string | null>(null);
  readonly mensajes = input.required<readonly MensajeSami[]>();
  readonly respuestasRapidas = input<readonly RespuestaRapidaSami[]>([]);
  /** SAMI está preparando mensajes (indicador de escritura) */
  readonly escribiendo = input(false);
  /** Conversación cerrada: solo el hilo */
  readonly soloLectura = input(false);
  /** Sin este texto, el botón dice «Presentar» (en pantallas angostas: «Ver la etapa») */
  readonly etiquetaRecoger = input<string | null>(null);

  readonly enviar = output<string>();
  readonly rapida = output<RespuestaRapidaSami>();
  readonly recoger = output<void>();

  protected readonly textos = TEXTOS_SAMI;
  protected readonly etiquetas = ETIQUETA_NATURALEZA;
  protected readonly borrador = signal('');

  private readonly lista = viewChild.required<ElementRef<HTMLElement>>('lista');

  constructor() {
    // Solo desplaza la lista (no la página) al llegar mensajes nuevos
    afterRenderEffect(() => {
      this.mensajes();
      this.escribiendo();
      const el = this.lista().nativeElement;
      if (typeof el.scrollTo === 'function')
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    });
  }

  protected tituloRecoger(): string {
    const e = this.etiquetaRecoger();
    return e ? TEXTOS_SAMI.tituloRecogerCon(e) : TEXTOS_SAMI.tituloRecoger;
  }

  protected escribir(e: Event): void {
    this.borrador.set((e.target as HTMLTextAreaElement).value);
  }

  protected tecla(e: KeyboardEvent): void {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      this.mandar();
    }
  }

  protected mandar(): void {
    const t = this.borrador();
    if (!t.trim()) return;
    this.enviar.emit(t);
    this.borrador.set('');
  }

  /** La rueda del mouse (o el trackpad vertical) desliza la fila de respuestas rápidas */
  protected rueda(e: WheelEvent): void {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX))
      (e.currentTarget as HTMLElement).scrollLeft += e.deltaY;
  }
}
