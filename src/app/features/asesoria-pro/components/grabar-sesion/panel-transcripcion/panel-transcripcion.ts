import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { AvisoStore } from '@core/state/aviso.store';
import { subtituloPanel, TEXTOS_SESION } from '../../../constants/textos-sesion';
import { enCurso, SesionGrabadaStore } from '../../../state/sesion-grabada.store';
import {
  formatoTiempo,
  SECCIONES_RESUMEN,
  SIN_CONTENIDO,
  textoDelResumen,
  textoDeTranscripcion,
} from '../../../utils/sesion-grabada';
import { Icono } from '../../icono/icono';

type Pestana = 'transcripcion' | 'resumen';

/**
 * «Ver transcripción» (PanelTranscripcion del laboratorio de Lovable): el panel lateral con lo transcrito (cada parte
 * con su minuto y quién habla), «Copiar» y el resumen con IA por secciones. Todo vive en la memoria de esta pestaña.
 * Escape lo cierra sin cerrar el journey y devuelve el foco a donde estaba.
 */
@Component({
  selector: 'nc-panel-transcripcion',
  imports: [Icono],
  templateUrl: './panel-transcripcion.html',
  styleUrl: './panel-transcripcion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelTranscripcion {
  private readonly store = inject(SesionGrabadaStore);
  private readonly avisos = inject(AvisoStore);

  readonly clave = input.required<string>();
  readonly cerrar = output<void>();

  protected readonly t = TEXTOS_SESION;
  protected readonly secciones = SECCIONES_RESUMEN;
  protected readonly sinContenido = SIN_CONTENIDO;
  protected readonly formatoTiempo = formatoTiempo;
  protected readonly pestanas: readonly { id: Pestana; nombre: string }[] = [
    { id: 'transcripcion', nombre: TEXTOS_SESION.pestanaTranscripcion },
    { id: 'resumen', nombre: TEXTOS_SESION.pestanaResumen },
  ];
  protected readonly pestana = signal<Pestana>('transcripcion');
  protected readonly confirmarBorrar = signal(false);
  /** Mientras se graba, la vista sigue lo último (si el asesor no subió a leer) */
  protected readonly siguiendo = signal(true);

  protected readonly sesion = computed(() => this.store.de(this.clave()));
  protected readonly segmentos = computed(() => this.sesion().segmentos);
  protected readonly fase = computed(() => this.sesion().fase);
  protected readonly resumen = computed(() => this.sesion().resumen);
  protected readonly subtitulo = computed(() => {
    const s = this.sesion();
    return subtituloPanel(s.modo, s.compartir, s.ms, s.fase, formatoTiempo(s.ms / 1000));
  });
  protected readonly enVivo = computed(() => enCurso(this.fase()) || this.fase() === 'terminando');
  protected readonly vacio = computed(() =>
    this.fase() === 'inactiva' || this.fase() === 'detenida'
      ? this.t.nadaTodavia
      : this.t.porPartes,
  );
  /** Se puede resumir: con algo transcrito, sin grabar y sin transcripción pendiente */
  protected readonly puede = computed(() => {
    const f = this.fase();
    return (
      this.segmentos().length > 0 &&
      f !== 'grabando' &&
      f !== 'pidiendo-permisos' &&
      f !== 'terminando'
    );
  });
  protected readonly porQueNo = computed(() => {
    const f = this.fase();
    if (!this.segmentos().length) return this.t.sinTexto;
    return f === 'grabando' || f === 'pidiendo-permisos'
      ? this.t.pausaParaResumir
      : this.t.esperaParaResumir;
  });
  protected readonly datos = computed(() => {
    const r = this.resumen();
    return r.estado === 'listo' ? r.datos : null;
  });
  /** Cada sección del resumen lista para pintar: vacía, un párrafo o una lista; las alertas con su ícono */
  protected readonly vistaResumen = computed(() => {
    const d = this.datos();
    if (!d) return [];
    return this.secciones.map(({ campo, titulo }) => {
      const v = d[campo];
      const items = v === null ? [] : typeof v === 'string' ? [v] : [...v];
      return {
        campo,
        titulo,
        items,
        parrafo: typeof v === 'string',
        alerta: campo === 'alertas' && items.length > 0,
      };
    });
  });

  private readonly cerrarBtn = viewChild.required<ElementRef<HTMLButtonElement>>('cerrarBtn');
  private readonly fin = viewChild<ElementRef<HTMLElement>>('fin');
  private readonly volverA = inject(DOCUMENT).activeElement as HTMLElement | null;

  constructor() {
    afterNextRender(() => this.cerrarBtn().nativeElement.focus());
    afterRenderEffect(() => {
      this.segmentos().length;
      if (this.siguiendo() && this.enVivo() && this.pestana() === 'transcripcion')
        this.fin()?.nativeElement.scrollIntoView?.({ block: 'end' });
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.volverA?.isConnected) this.volverA.focus();
    });
  }

  protected escape(e: Event): void {
    e.stopPropagation();
    if (this.confirmarBorrar()) this.confirmarBorrar.set(false);
    else this.cerrar.emit();
  }

  protected resumir(): void {
    this.store.pedirResumen(this.clave());
  }

  protected async copiarTranscripcion(): Promise<void> {
    await this.copiar(textoDeTranscripcion(this.segmentos()), this.t.copiada);
  }

  protected async copiarResumen(): Promise<void> {
    const d = this.datos();
    if (d) await this.copiar(textoDelResumen(d), this.t.resumenCopiado);
  }

  protected borrar(): void {
    this.store.borrar(this.clave());
    this.confirmarBorrar.set(false);
    this.cerrar.emit();
  }

  private async copiar(texto: string, listo: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(texto);
      this.avisos.mostrar(listo);
    } catch {
      this.avisos.mostrar(this.t.noCopio);
    }
  }
}
