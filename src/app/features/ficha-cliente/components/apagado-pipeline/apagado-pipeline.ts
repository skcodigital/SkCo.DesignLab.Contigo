import {
  afterNextRender,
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
import { NgTemplateOutlet } from '@angular/common';
import { UiStore } from '@core/state/ui.store';
import {
  ESPERA_PIPELINE_S,
  FECHA_APAGADO_PIPELINE,
  FUNCIONES_EN_CONTIGO,
  HOY_PIPELINE,
  REUNION_AYUDA_PIPELINE,
} from '@features/ficha-cliente/constants/pipeline';
import { TEXTOS_FICHA } from '@features/ficha-cliente/constants/textos';
import { FuncionPipelineId } from '@features/ficha-cliente/interfaces/pipeline';
import { formatoFechaLarga } from '@features/ficha-cliente/utils/fechas';
import { diasParaApagado, estadoReunion } from '@features/ficha-cliente/utils/pipeline';

const TEXTOS = TEXTOS_FICHA.pipeline;
const ENFOCABLES = 'button:not([disabled])';

/**
 * Modal del apagado de Pipeline: la abre «Ir a Pipeline» en la ficha del cliente y en la del contrato.
 * Cuenta por qué se apaga, cuándo, y lleva a cada función que ya está en Contigo. Antes de la fecha deja seguir a
 * Pipeline, pero después de {@link ESPERA_PIPELINE_S} segundos; desde la fecha ya no lo ofrece.
 * El padre la pinta con `@if`: al montarse bloquea el scroll y arranca la espera; al desmontarse devuelve el foco.
 */
@Component({
  selector: 'nc-apagado-pipeline',
  imports: [NgTemplateOutlet],
  templateUrl: './apagado-pipeline.html',
  styleUrl: './apagado-pipeline.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApagadoPipeline {
  readonly cerrar = output<void>();
  /** Lleva a la función en Contigo. */
  readonly ir = output<FuncionPipelineId>();
  /** El asesor sigue a Pipeline de todas formas. */
  readonly continuar = output<void>();

  private readonly ui = inject(UiStore);
  private readonly caja = viewChild.required<ElementRef<HTMLElement>>('caja');
  private readonly previo = inject(DOCUMENT).activeElement;

  /** El listado de funciones que ya están en Contigo */
  protected readonly conFunciones = true;
  /** Desde la ficha del contrato cada función lleva a su sección; desde la del cliente el listado solo informa */
  readonly navegable = input(true);
  protected readonly funciones = FUNCIONES_EN_CONTIGO;
  protected readonly espera = ESPERA_PIPELINE_S;
  /** «martes 15 de diciembre de 2026» */
  protected readonly fecha = `${FECHA_APAGADO_PIPELINE.toLocaleDateString('es-CO', { weekday: 'long' })} ${formatoFechaLarga(FECHA_APAGADO_PIPELINE)}`;
  private readonly hoy = inject(HOY_PIPELINE)();
  protected readonly dias = diasParaApagado(this.hoy);
  /** La sala de ayuda en Teams: solo la semana del apagado */
  protected readonly reunion = estadoReunion(this.hoy, REUNION_AYUDA_PIPELINE);
  protected readonly enlaceReunion = REUNION_AYUDA_PIPELINE.enlace;
  protected readonly textosReunion = TEXTOS.reunion;
  protected readonly apagado = this.dias <= 0;
  protected readonly faltan = TEXTOS.faltan(this.dias);

  /** Segundos que faltan para poder continuar a Pipeline. */
  protected readonly restantes = signal(this.apagado ? 0 : ESPERA_PIPELINE_S);
  /** Para el lector de pantalla: solo se anuncia al abrir y cuando ya se puede continuar. */
  protected readonly anuncio = computed(() =>
    this.apagado ? '' : this.restantes() > 0 ? TEXTOS.esperar(ESPERA_PIPELINE_S) : TEXTOS.listo,
  );

  constructor() {
    this.ui.set('pp-md-abierta', true);
    const reloj = this.apagado
      ? undefined
      : setInterval(() => {
          this.restantes.update((s) => Math.max(0, s - 1));
          if (this.restantes() === 0) clearInterval(reloj);
        }, 1000);
    afterNextRender(() => this.caja().nativeElement.focus());
    inject(DestroyRef).onDestroy(() => {
      clearInterval(reloj);
      this.ui.set('pp-md-abierta', false);
      if (this.previo instanceof HTMLElement && this.previo.isConnected) this.previo.focus();
    });
  }

  protected clicVelo(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cerrar.emit();
  }

  protected alTeclear(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      this.cerrar.emit();
      return;
    }
    if (e.key !== 'Tab') return;
    const focos = [...this.caja().nativeElement.querySelectorAll<HTMLElement>(ENFOCABLES)];
    const primero = focos[0];
    const ultimo = focos[focos.length - 1];
    const activo = this.caja().nativeElement.ownerDocument.activeElement;
    if (e.shiftKey && (activo === primero || activo === this.caja().nativeElement)) {
      e.preventDefault();
      ultimo?.focus();
    } else if (!e.shiftKey && activo === ultimo) {
      e.preventDefault();
      primero?.focus();
    }
  }
}
