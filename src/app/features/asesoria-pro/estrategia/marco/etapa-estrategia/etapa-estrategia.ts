import { PENDIENTE_RESULTADOS } from '../wrapped-portafolio/diapositivas-estrategia';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, output, signal, untracked } from '@angular/core';
import { CasosEstrategia } from '../../state/casos-estrategia';
import { Icono } from '../../../components/icono/icono';
import { explicacionDeParte, TEXTOS_SAMI } from '../../constants/sami';
import { MotivoMision, MOTIVOS_MISION, ParteId, PARTES_ESTRATEGIA, PREGUNTA_MOTIVO, TEXTOS_ESTRATEGIA } from '../../constants/textos';
import { ParteAlternativas } from '../../partes/alternativas/parte-alternativas';
import { ParteCliente } from '../../partes/cliente/parte-cliente';
import { ParteConversacion } from '../../partes/conversacion/parte-conversacion';
import { ParteDecision } from '../../partes/decision/parte-decision';
import { PartePortafolio } from '../../partes/portafolio/parte-portafolio';
import { WrappedPortafolio } from '../wrapped-portafolio/wrapped-portafolio';
import { ReportePortafolio } from '../reporte-portafolio/reporte-portafolio';
import { EstrategiaUiStore } from '../../state/estrategia-ui.store';
import { EstrategiaStore } from '../../state/estrategia.store';
import { AvanceEstrategia, BLOQUEO_SIN_CONTRATO } from '../../state/avance-estrategia';

/**
 * La tarjeta de la parte abierta (SeccionContinua de WN): antetítulo, pregunta, «Ver detalle» si la parte aporta una
 * pestaña al panel, «Pregúntale a SAMI» (solo para el asesor: no en modo presentación), el cuerpo de la parte y el pie
 * con «Atrás» y «Continuar». La Decisión pone sus propios botones.
 * Es un componente aparte para quedar dentro de `#jm-velo` y tomar la variante oscura de la etapa.
 */
/** Lo que espera un paso antes de mostrar el «cargando» con SAMI */
const ESPERA_SAMI_MS = 3000;

@Component({
  selector: 'nc-etapa-estrategia',
  imports: [
    Icono,
    ParteCliente,
    PartePortafolio,
    ParteAlternativas,
    ParteConversacion,
    ParteDecision,
    WrappedPortafolio,
    ReportePortafolio,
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
  /** «Salir» del Cierre ya registrado */
  readonly salir = output<void>();

  protected readonly textos = TEXTOS_ESTRATEGIA;
  protected readonly textosSami = TEXTOS_SAMI;
  protected readonly actual = this.store.actual;
  protected readonly presentando = this.ui.presentando;
  protected readonly motivos = MOTIVOS_MISION;
  protected readonly preguntaMotivo = PREGUNTA_MOTIVO;
  protected readonly motivo = computed(() => this.store.motivo());
  protected readonly soloLectura = this.store.soloLectura;
  /** En el paso 3, «Continuar» espera a que se vean los resultados de la nueva estrategia */
  /** Ver la presentación de resultados ya no es obligatorio para continuar (16-dic-2026): true lo vuelve a pedir */
  private readonly resultadosObligatorios = false;
  protected readonly faltanResultados = computed(
    () => this.resultadosObligatorios && this.actual() === 'alternativas' && !this.store.resultadosVistos(),
  );
  protected readonly pendienteResultados = PENDIENTE_RESULTADOS;
  /** En el paso 1, sin un contrato de Multifund no se avanza */
  private readonly avance = inject(AvanceEstrategia);

  /**
   * Regla: al cambiar de paso, si lo que pide el paso tarda más de 3 segundos en llegar, SAMI avisa que lo está
   * preparando; se quita en cuanto llega todo.
   */
  private readonly casos = inject(CasosEstrategia);
  protected readonly samiCargando = signal(false);
  private timerSami: ReturnType<typeof setTimeout> | undefined;
  private readonly alCambiarPaso = effect(() => {
    this.actual();
    untracked(() => {
      clearTimeout(this.timerSami);
      this.samiCargando.set(false);
      this.timerSami = setTimeout(() => this.samiCargando.set(this.casos.pendientes() > 0), ESPERA_SAMI_MS);
    });
  });
  private readonly alLlegarTodo = effect(() => {
    if (this.casos.pendientes() === 0) untracked(() => this.samiCargando.set(false));
  });
  private readonly limpiarSami = inject(DestroyRef).onDestroy(() => clearTimeout(this.timerSami));
  protected readonly sinContrato = computed(() => this.actual() === 'situacion' && this.avance.sinContrato());
  protected readonly bloqueoSinContrato = BLOQUEO_SIN_CONTRATO;
  protected readonly parte = computed(
    () => PARTES_ESTRATEGIA.find((p) => p.id === this.actual()) ?? PARTES_ESTRATEGIA[0],
  );

  /** «Atrás» si hay anterior; «Continuar» si hay siguiente y la conversación sigue abierta */
  protected readonly pie = computed(() => {
    if (this.actual() === 'decision') return null;
    const i = PARTES_ESTRATEGIA.findIndex((p) => p.id === this.actual());
    const anterior = PARTES_ESTRATEGIA[i - 1]?.id ?? null;
    // También en solo lectura: «Continuar» recorre las secciones de la conversación registrada
    const siguiente = PARTES_ESTRATEGIA[i + 1]?.id ?? null;
    return anterior || siguiente ? { anterior, siguiente } : null;
  });

  /** «Continuar a composición y desempeño», «Continuar a armar estrategia»… */
  protected textoContinuar(id: string): string {
    const p = PARTES_ESTRATEGIA.find((x) => x.id === id);
    return p ? `Continuar a ${p.nombre.toLowerCase()}` : this.textos.continuar;
  }

  protected elegirMotivo(m: MotivoMision): void {
    this.store.cambiarMotivo(m);
  }

  protected abrirDetalle(): void {
    this.ui.abrirDetalle('mercado');
  }

  /** SAMI explica la parte en su panel (qué responde y qué cubre) y, si estaba recogido, se abre */
  protected preguntarSami(): void {
    this.store.publicarSami(explicacionDeParte(this.parte()));
    this.ui.abrirSami();
  }
}
