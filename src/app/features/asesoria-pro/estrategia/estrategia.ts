import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { UiStore } from '@core/state/ui.store';
import { Icono } from '../components/icono/icono';
import { CierreExitosoModal } from '../journey/etapa-acuerdo/cierre-exitoso-modal/cierre-exitoso-modal';
import { CLIENTE } from '../data/conversaciones.mock';
import { deIso, fCorta } from '../utils/formato';
import { ParteId, PARTES_ESTRATEGIA, TEXTOS_ESTRATEGIA } from './constants/textos';
import { EtapaEstrategia } from './marco/etapa-estrategia/etapa-estrategia';
import { PanelDetalleEstrategia } from './marco/panel-detalle/panel-detalle';
import { PrototipoEstrategia } from './marco/prototipo-estrategia/prototipo-estrategia';
import { ResumenEstrategia } from './marco/resumen-estrategia/resumen-estrategia';
import { SamiJourney } from './sami/sami-journey/sami-journey';
import { EstrategiaUiStore } from './state/estrategia-ui.store';
import { EstrategiaStore } from './state/estrategia.store';
import { AvanceEstrategia } from './state/avance-estrategia';
import { GrabarSesion } from '../components/grabar-sesion/grabar-sesion';

/**
 * Journey «Revisión de estrategia de inversión» (laboratorio) a pantalla del área de contenido, con el mismo marco que
 * «Acompañamiento al retirar»: encabezado «Salir · journey · cliente», título, pasos, tarjeta Resumen y una parte a la
 * vez. Es un espacio de trabajo libre: las cinco partes se abren en cualquier orden y nada avanza solo; una parte vista
 * cuenta como revisada y la Decisión se completa al registrarla. A la izquierda va SAMI (acoplado o recogido en el
 * riel), que publica lo suyo la primera vez que se abre cada parte. Abajo a la derecha va el panel «Prototipo» (casos y
 * demoras; no es parte del diseño). Al cerrar emite los segundos que estuvo abierto.
 */
@Component({
  selector: 'nc-estrategia',
  imports: [
    Icono,
    ResumenEstrategia,
    EtapaEstrategia,
    PanelDetalleEstrategia,
    CierreExitosoModal,
    PrototipoEstrategia,
    SamiJourney,
    GrabarSesion,
  ],
  templateUrl: './estrategia.html',
  styleUrl: './estrategia.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [EstrategiaUiStore],
  host: {
    '(document:keydown.escape)': 'escape()',
    '(window:resize)': 'encajar()',
  },
})
export class Estrategia {
  private readonly store = inject(EstrategiaStore);
  private readonly uiPagina = inject(UiStore);
  private readonly doc = inject(DOCUMENT);
  protected readonly ui = inject(EstrategiaUiStore);

  /** Segundos que estuvo abierto */
  readonly cerrar = output<number>();
  /** «Calificar experiencia» en el aviso de cierre: Planeación Pro abre la encuesta de esa conversación al salir */
  readonly calificar = output<number>();

  /** SAMI (el riel y su panel) en el journey: oculto (16-dic-2026); true lo devuelve */
  protected readonly conSami = false;
  protected readonly textos = TEXTOS_ESTRATEGIA;
  protected readonly titulo = `${TEXTOS_ESTRATEGIA.titulo} · ${CLIENTE.nombre}`;
  protected readonly ro = this.store.soloLectura;
  /** La grabación de esta conversación («Grabar sesión») */
  protected readonly claveSesion = this.store.claveSesion;
  protected readonly actual = this.store.actual;
  protected readonly parte = computed(
    () => PARTES_ESTRATEGIA.find((p) => p.id === this.actual()) ?? PARTES_ESTRATEGIA[0],
  );

  private readonly avance = inject(AvanceEstrategia);
  protected readonly pasos = computed(() => {
    const actual = this.actual();
    // Sin contrato de Multifund solo se puede estar en el paso 1
    const bloqueado = this.avance.sinContrato();
    const completas = this.store.completas();
    return PARTES_ESTRATEGIA.map((p) => {
      const on = p.id === actual;
      const ok = completas.has(p.id);
      return {
        id: p.id,
        nombre: p.nombre,
        on,
        ok,
        bloqueado: bloqueado && p.id !== 'situacion',
        sr: on
          ? TEXTOS_ESTRATEGIA.pasoActual
          : ok
            ? TEXTOS_ESTRATEGIA.pasoCompleta
            : TEXTOS_ESTRATEGIA.pasoPendiente,
      };
    });
  });

  /** El aviso del journey cerrado y, mientras no tenga encuesta, «Calificar experiencia» (CierreDelJourney de WN) */
  protected readonly cierreAviso = computed(() => {
    const st = this.store.st();
    const r = st.registrada;
    return r
      ? {
          texto: TEXTOS_ESTRATEGIA.cierreSeguimiento(fCorta(deIso(r.segHasta))),
          calificar: !st.calificada,
        }
      : null;
  });

  protected calificarExperiencia(): void {
    const i = this.store.viendo();
    this.cerrarJourney();
    this.calificar.emit(i);
  }

  // --- Modal de éxito al registrar el Cierre (como en «Acompañamiento al retirar») ---
  protected readonly exito = signal(false);
  /** «Enviar resumen de la conversación al cliente» marcado en Próximos pasos */
  protected readonly alCliente = computed(() => this.store.decision().pasos.includes('enviar-resumen'));
  private saliendo = false;

  /** Al cerrar la modal de éxito el asesor sale del journey */
  protected cambioExito(abierta: boolean): void {
    this.exito.set(abierta);
    if (!abierta && !this.saliendo) {
      this.saliendo = true;
      this.cerrarJourney();
    }
  }

  /** «Calificar experiencia»: sale del journey y Planeación Pro abre la encuesta */
  protected calificarDesdeExito(): void {
    if (this.saliendo) return;
    this.saliendo = true;
    this.calificarExperiencia();
  }

  /** Borde inferior del header del shell (en móvil su alto varía): `--jw-top` */
  protected readonly top = signal<string | null>(null);

  private readonly velo = viewChild.required<ElementRef<HTMLElement>>('velo');
  /** Lo que hace scroll: el journey (SAMI queda quieto a su izquierda) */
  private readonly journey = viewChild.required<ElementRef<HTMLElement>>('journey');
  private readonly scroll = viewChild.required<ElementRef<HTMLElement>>('scroll');
  private readonly salir = viewChild.required<ElementRef<HTMLButtonElement>>('salir');
  private readonly abiertoDesde = Date.now();

  constructor() {
    this.uiPagina.set('jw-abierto', true);
    const body = this.doc.body;
    body.style.overflow = 'hidden';
    inject(DestroyRef).onDestroy(() => {
      this.uiPagina.set('jw-abierto', false);
      body.style.overflow = '';
    });
    afterNextRender(() => {
      this.encajar();
      this.salir().nativeElement.focus();
      // Reabrir el journey cuenta como ver la parte donde quedó. Ya pintado, como en Lovable: si es la primera vez,
      // lo que SAMI publica llega como mensaje nuevo
      this.store.visitarActual();
    });
    // Registrar el Cierre en esta sesión abre la modal de éxito (no al reabrir una conversación ya cerrada)
    let yaRegistrada = this.store.registrada() !== null;
    effect(() => {
      const r = this.store.registrada();
      if (r && !yaRegistrada) this.exito.set(true);
      yaRegistrada = r !== null;
    });
    // Una parte a la vez: cada cambio de parte vuelve arriba
    afterRenderEffect(() => {
      this.actual();
      this.scroll().nativeElement.scrollTop = 0;
      this.journey().nativeElement.scrollTop = 0;
    });
  }

  protected ir(p: ParteId): void {
    if (p === this.actual()) this.journey().nativeElement.scrollTo({ top: 0, behavior: 'smooth' });
    else this.store.ir(p);
  }

  protected cerrarJourney(): void {
    this.cerrar.emit(Math.round((Date.now() - this.abiertoDesde) / 1000));
  }

  protected clicVelo(e: MouseEvent): void {
    if (e.target === this.velo().nativeElement) this.cerrarJourney();
  }

  protected escape(): void {
    if (!this.ui.detalle() && !this.exito()) this.cerrarJourney();
  }

  /** Mide el header del shell para ocupar solo el área de contenido */
  protected encajar(): void {
    const h = this.doc.querySelector('header');
    this.top.set(h ? Math.max(0, Math.round(h.getBoundingClientRect().bottom)) + 'px' : null);
  }
}
