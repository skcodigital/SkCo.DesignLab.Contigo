import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { AvisoStore } from '@core/state/aviso.store';
import { AVISOS_GRABACION, TEXTO_AUTORIZACION, TEXTOS_SESION } from '../../constants/textos-sesion';
import { enCurso, SesionGrabadaStore } from '../../state/sesion-grabada.store';
import {
  formaDe,
  formatoTiempo,
  type Compartir,
  type ModoGrabacion,
} from '../../utils/sesion-grabada';
import { Icono } from '../icono/icono';
import { DialogoGrabar } from './dialogo-grabar/dialogo-grabar';
import { PanelTranscripcion } from './panel-transcripcion/panel-transcripcion';

/** Los tiempos de la ficción: lo que en el laboratorio de Lovable tardan el navegador, el modelo y la IA */
const DEMORA_PERMISOS_MS = 900;
const DEMORA_TERMINAR_MS = 1500;
const DEMORA_RESUMEN_MS = 1800;
const TIC_MS = 250;

/**
 * «Grabar sesión» en el encabezado de los journeys (GrabarSesion del laboratorio de Lovable), con una grabación
 * ficticia: el asesor confirma la autorización del cliente y el tipo de reunión, graba con pausa y reanudación, y ve
 * lo transcrito y el resumen con IA en el panel lateral. En solo lectura no se graba, pero se ve lo que ya se transcribió.
 * Al salir del journey la grabación se detiene y lo transcrito se conserva.
 */
@Component({
  selector: 'nc-grabar-sesion',
  imports: [Icono, DialogoGrabar, PanelTranscripcion],
  templateUrl: './grabar-sesion.html',
  styleUrl: './grabar-sesion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GrabarSesion {
  private readonly store = inject(SesionGrabadaStore);
  private readonly avisos = inject(AvisoStore);

  /** La conversación que se graba (claveSesion) */
  readonly clave = input.required<string>();
  /** Conversación cerrada: no se graba, pero se puede ver lo que ya se transcribió */
  readonly soloLectura = input(false);

  protected readonly t = TEXTOS_SESION;
  protected readonly autorizacion = TEXTO_AUTORIZACION;
  protected readonly dialogo = signal(false);
  protected readonly panel = signal(false);

  protected readonly sesion = computed(() => this.store.de(this.clave()));
  protected readonly fase = computed(() => this.sesion().fase);
  private readonly resumen = computed(() => this.sesion().resumen.estado);
  protected readonly grabando = computed(() => enCurso(this.fase()));
  protected readonly hayTexto = computed(() => this.sesion().segmentos.length > 0);
  protected readonly tiempo = computed(() => formatoTiempo(this.sesion().ms / 1000));
  protected readonly estado = computed(() =>
    this.fase() === 'pidiendo-permisos'
      ? this.t.esperandoPermisos
      : this.fase() === 'en-pausa'
        ? this.t.enPausa
        : this.t.grabando,
  );
  /** En solo lectura, sin nada transcrito ni grabándose, no se muestra */
  protected readonly visible = computed(
    () => !this.soloLectura() || this.hayTexto() || this.grabando() || this.fase() === 'terminando',
  );
  protected readonly aviso = computed(() => {
    const a = this.sesion().aviso;
    return a ? AVISOS_GRABACION[a] : null;
  });
  /** La forma de reunión de la transcripción que ya hay: se sigue en ella con la misma */
  protected readonly formaFija = computed(() =>
    this.hayTexto() ? formaDe(this.sesion().modo, this.sesion().compartir) : null,
  );

  constructor() {
    // Los tiempos de la ficción: permisos, el reloj de la grabación, terminar de transcribir y el resumen
    effect((onCleanup) => {
      const clave = this.clave();
      const fase = this.fase();
      const resumen = this.resumen();
      const timers: ReturnType<typeof setTimeout>[] = [];
      let reloj: ReturnType<typeof setInterval> | undefined;
      untracked(() => {
        if (fase === 'pidiendo-permisos')
          timers.push(setTimeout(() => this.store.permisos(clave), DEMORA_PERMISOS_MS));
        if (fase === 'terminando')
          timers.push(setTimeout(() => this.store.terminar(clave), DEMORA_TERMINAR_MS));
        if (resumen === 'pidiendo')
          timers.push(setTimeout(() => this.store.resumenListo(clave), DEMORA_RESUMEN_MS));
        if (fase === 'grabando') {
          let antes = Date.now();
          reloj = setInterval(() => {
            const ahora = Date.now();
            this.store.tic(clave, ahora - antes);
            antes = ahora;
          }, TIC_MS);
        }
      });
      onCleanup(() => {
        timers.forEach(clearTimeout);
        clearInterval(reloj);
      });
    });
    // Al salir del journey se detiene; lo transcrito y el resumen quedan
    inject(DestroyRef).onDestroy(() => {
      const clave = this.clave();
      this.store.detenerAlSalir(clave);
      this.store.resumenListo(clave);
    });
  }

  protected abrirDialogo(): void {
    if (this.store.grabandoOtra(this.clave())) {
      this.avisos.mostrar(this.t.otraGrabando);
      return;
    }
    this.store.cerrarAviso(this.clave());
    this.dialogo.set(true);
  }

  protected empezar(e: { modo: ModoGrabacion; compartir: Compartir | null }): void {
    if (!this.store.empezar(this.clave(), e.modo, e.compartir ?? undefined))
      this.avisos.mostrar(this.t.otraGrabando);
  }

  protected pausar(): void {
    this.store.pausar(this.clave());
  }

  protected reanudar(): void {
    this.store.reanudar(this.clave());
  }

  protected detener(): void {
    this.store.detener(this.clave());
  }

  protected cerrarAviso(): void {
    this.store.cerrarAviso(this.clave());
  }
}
