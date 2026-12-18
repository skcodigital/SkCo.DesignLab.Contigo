import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { AvisoStore } from '@core/state/aviso.store';
import { Descarte, MisionesStore, textoMotivo } from '@core/state/misiones.store';
import { UiStore } from '@core/state/ui.store';
import { guardarLocal, guardarSesion, leerLocal, leerSesion } from '@core/utils/safe-storage';
import { DescartarMisionModal } from '@shared/components/descartar-mision-modal/descartar-mision-modal';
import { TEXTOS, TONO_HISTORIAL } from '../../constants/textos';
import { CLIENTE, HOY } from '../../data/conversaciones.mock';
import { Journey } from '../../journey/journey';
import { JourneyCarga } from '../../journey/journey-carga/journey-carga';
import { ConversacionesStore } from '../../state/conversaciones.store';
import { deIso, fechaCorta, fNumerica } from '../../utils/formato';
import { MotivoMision, PARTES_ESTRATEGIA, TEXTOS_ESTRATEGIA } from '../../estrategia/constants/textos';
import { Estrategia } from '../../estrategia/estrategia';
import { MisionPruebaModal } from '../../estrategia/marco/mision-prueba-modal/mision-prueba-modal';
import { EstrategiaStore, partesCompletas } from '../../estrategia/state/estrategia.store';
import { CopCabecera, VistaPlaneacion } from '../cop-cabecera/cop-cabecera';
import { CopHistorial, FilaHistorial } from '../cop-historial/cop-historial';
import { ResumenAcompanamiento } from '../../estrategia/marco/resumen-acompanamiento/resumen-acompanamiento';
import { CopOtras } from '../cop-otras/cop-otras';
import { IntroPlaneacion } from '../intro-planeacion/intro-planeacion';
import { EncuestaExperienciaModal, RespuestaEncuesta } from '../encuesta-experiencia/encuesta-experiencia-modal';

/** Solo la primera vez que se abre Planeación Pro en la sesión se muestra el loading introductorio. */
const INTRO_VISTA_KEY = 'nc-asesoria-intro';
const INTRO_MS = 1350;
const INTRO_CORTA_MS = 400;
/** La intro «¿Qué es Planeación Pro?» se muestra sola solo la primera vez que el asesor entra (en este navegador). */
const BIENVENIDA_KEY = 'nc-planeacion-intro-vista';

type Fase = 'cerrado' | 'cargando' | 'abierto';

/**
 * Pestaña «Planeación Pro» (`copiloto`) de la ficha en modo misión: misión de Óscar (señal de Dali Oportunidades),
 * otras conversaciones, historial, el journey «Acompañamiento al retirar» y, desde «Otras misiones», el journey del
 * laboratorio «Revisión de estrategia de inversión» (empieza con una misión de prueba).
 */
/** La modal «Misión de prueba» antes de abrir Planeación Pro: oculta (16-dic-2026); true la devuelve */
const CON_MODAL_MISION = false;

/**
 * Un acompañamiento registrado se abre desde el historial en el journey en solo lectura (decisión de diseño). La modal
 * «Resumen del acompañamiento» paso a paso queda apagada por si se retoma.
 */
const CON_RESUMEN_MODAL = false;

@Component({
  selector: 'nc-copiloto-panel',
  imports: [
    CopCabecera,
    CopOtras,
    CopHistorial,
    DescartarMisionModal,
    JourneyCarga,
    Journey,
    IntroPlaneacion,
    EncuestaExperienciaModal,
    Estrategia,
    MisionPruebaModal,
    ResumenAcompanamiento,
  ],
  templateUrl: './copiloto-panel.html',
  styleUrl: './copiloto-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CopilotoPanel {
  protected readonly store = inject(ConversacionesStore);
  private readonly misiones = inject(MisionesStore);
  private readonly aviso = inject(AvisoStore);
  private readonly ui = inject(UiStore);

  protected readonly nombre = CLIENTE.nombre;
  protected readonly senal = CLIENTE.senal;
  protected readonly textos = TEXTOS;

  // ---- Loading introductorio (clases `intro` / `revela`) ----
  protected readonly intro = signal(false);
  protected readonly revela = signal(false);

  /** Intro de 3 pasos de Planeación Pro. */
  protected readonly bienvenida = signal(false);

  // ---- Vista y misión ----
  protected readonly vista = signal<VistaPlaneacion>('journeys');
  protected readonly gestionada = this.store.gestionada;
  protected readonly enCurso = this.store.misionEnCurso;
  protected readonly descarte = computed(() => this.misiones.descartes()[CLIENTE.id] ?? null);
  protected readonly motivoDescarte = computed(() => {
    const d = this.descarte();
    return d ? textoMotivo(d) || TEXTOS.sinMotivo : '';
  });
  protected readonly verTarjeta = computed(() => !this.gestionada() && !this.descarte());
  protected readonly estadoMision = computed(() => TEXTOS.misionEnCurso(this.store.etapasMision()));
  protected readonly ultima = computed(() => (this.store.hayNuevas() ? fechaCorta(HOY) : CLIENTE.ultima));
  protected readonly hechas = computed(() => (this.gestionada() ? 1 : 0));
  protected readonly historial = this.store.historial;

  protected readonly descartarAbierta = signal(false);
  private avisoDescarte: number | null = null;

  // ---- Encuesta de experiencia (tras registrar un cierre) ----
  protected readonly encuestaPendiente = this.store.encuestaPendiente;
  protected readonly sinCalificar = this.store.sinCalificar;
  protected readonly encuestaAbierta = signal(false);
  /** Conversación que se está calificando. */
  private encuestaDe: number | null = null;
  /** Conversación del journey de estrategia (laboratorio) que se está calificando: su índice */
  private encuestaEstrategia: number | null = null;
  /** El journey que se califica (título de la encuesta) */
  protected readonly journeyEncuesta = signal<string>(TEXTOS.tituloJourney);

  protected abrirEncuesta(id: number | null): void {
    if (id === null) return;
    this.encuestaDe = id;
    this.encuestaEstrategia = null;
    this.journeyEncuesta.set(TEXTOS.tituloJourney);
    this.encuestaAbierta.set(true);
  }

  protected abrirEncuestaEstrategia(i: number): void {
    this.encuestaDe = null;
    this.encuestaEstrategia = i;
    this.journeyEncuesta.set(TEXTOS_ESTRATEGIA.titulo);
    this.encuestaAbierta.set(true);
  }

  protected enviarEncuesta(_r: RespuestaEncuesta): void {
    if (this.encuestaDe !== null) this.store.calificar(this.encuestaDe);
    if (this.encuestaEstrategia !== null) this.estrategia.calificar(this.encuestaEstrategia);
    this.encuestaDe = null;
    this.encuestaEstrategia = null;
  }

  // ---- Journey ----
  protected readonly fase = signal<Fase>('cerrado');

  // ---- Journey del laboratorio «Revisión de estrategia de inversión» ----
  private readonly estrategia = inject(EstrategiaStore);
  protected readonly faseEstrategia = signal<Fase>('cerrado');
  protected readonly misionPruebaAbierta = signal(false);
  /** «En curso · n de 5 partes revisadas» mientras haya una conversación abierta */
  protected readonly estadoEstrategia = computed(() => {
    const c = this.estrategia.enCurso();
    return c ? TEXTOS_ESTRATEGIA.enCurso(partesCompletas(c).size) : null;
  });
  /** Sus conversaciones en el historial (la más reciente primero) */
  protected readonly historialEstrategia = computed<FilaHistorial[]>(() =>
    this.estrategia.conversaciones().flatMap((c, i) => {
      if (!c.mision) return [];
      const [estado, tono] = c.registrada ? TONO_HISTORIAL['cerrada-seguimiento'] : TONO_HISTORIAL['en-curso'];
      const min = c.segundos > 0 ? Math.max(1, Math.round(c.segundos / 60)) : 0;
      return [
        {
          id: i,
          titulo: TEXTOS_ESTRATEGIA.titulo,
          detalle: TEXTOS.conversacionDel(fNumerica(deIso(c.mision.fecha)), min),
          estado,
          tono,
          calificar: c.registrada !== null && !c.calificada,
        },
      ];
    }),
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    if (leerSesion(INTRO_VISTA_KEY) === '1') {
      this.revela.set(true);
      this.mostrarBienvenida();
    } else {
      guardarSesion(INTRO_VISTA_KEY, '1');
      const corto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.intro.set(true);
      this.ui.set('cop-cargando', true);
      const t = setTimeout(() => {
        this.intro.set(false);
        this.ui.set('cop-cargando', false);
        this.revela.set(true);
        this.mostrarBienvenida();
      }, corto ? INTRO_CORTA_MS : INTRO_MS);
      destroyRef.onDestroy(() => clearTimeout(t));
    }
    destroyRef.onDestroy(() => this.ui.set('cop-cargando', false));
  }

  /** Primera vez: abre la intro y la deja marcada como vista. */
  private mostrarBienvenida(): void {
    if (leerLocal(BIENVENIDA_KEY) === '1') return;
    guardarLocal(BIENVENIDA_KEY, '1');
    this.bienvenida.set(true);
  }

  protected abrirMision(): void {
    if (this.fase() !== 'cerrado') return;
    this.store.abrirMision();
    this.fase.set('cargando');
  }

  /** «Acompañamiento al retirar» desde «Otras misiones»: retoma la misión si sigue activa; si no, abre una nueva */
  protected abrirRetiro(): void {
    if (this.verTarjeta()) this.abrirMision();
    else this.abrirCatalogo();
  }

  protected abrirCatalogo(): void {
    if (this.fase() !== 'cerrado') return;
    this.store.abrirCatalogo();
    this.fase.set('cargando');
  }

  protected abrirHistorial(id: number): void {
    if (this.fase() !== 'cerrado') return;
    this.store.abrirConversacion(id);
    this.fase.set('cargando');
  }

  protected cerrarJourney(segundos: number): void {
    this.store.cerrarJourney(segundos);
    this.fase.set('cerrado');
    if (this.store.tomarEncuestaAlSalir()) this.abrirEncuesta(this.store.alertaId());
  }

  /** Con una conversación en curso la reabre; si no, pide la misión de prueba */
  protected abrirEstrategia(): void {
    if (this.fase() !== 'cerrado' || this.faseEstrategia() !== 'cerrado') return;
    if (this.estrategia.enCurso()) {
      this.estrategia.verEnCurso();
      this.faseEstrategia.set('cargando');
    } else if (CON_MODAL_MISION) this.misionPruebaAbierta.set(true);
    // Sin la modal: abre directo con una misión de revisión periódica
    else this.crearMisionPrueba('revision-periodica');
  }

  protected crearMisionPrueba(motivo: MotivoMision): void {
    this.estrategia.crearMision(motivo);
    this.faseEstrategia.set('cargando');
  }

  /** El acompañamiento registrado cuyo resumen está abierto (índice en la lista) */
  protected readonly resumenDe = signal<number | null>(null);
  protected readonly estadoResumen = computed(() => {
    const i = this.resumenDe();
    return i === null ? null : (this.estrategia.conversaciones()[i] ?? null);
  });

  /** Del historial: si ya se registró, abre su resumen paso a paso; si sigue en curso, la conversación */
  protected abrirHistorialEstrategia(i: number): void {
    if (this.fase() !== 'cerrado' || this.faseEstrategia() !== 'cerrado') return;
    if (CON_RESUMEN_MODAL && this.estrategia.conversaciones()[i]?.registrada) {
      this.resumenDe.set(i);
      return;
    }
    this.verConversacionEstrategia(i);
  }

  /** Abre la conversación en el journey (en solo lectura si ya se registró) */
  protected verConversacionEstrategia(i: number | null): void {
    this.resumenDe.set(null);
    if (i === null) return;
    this.estrategia.ver(i);
    // Una conversación registrada se recorre desde el paso 1
    if (this.estrategia.conversaciones()[i]?.registrada) this.estrategia.ir(PARTES_ESTRATEGIA[0].id);
    this.faseEstrategia.set('cargando');
  }

  protected cerrarEstrategia(segundos: number): void {
    this.estrategia.sumarSegundos(segundos);
    this.faseEstrategia.set('cerrado');
  }

  protected pedirDescarte(e: Event): void {
    e.stopPropagation();
    this.descartarAbierta.set(true);
  }

  protected descartar(d: Descarte): void {
    this.misiones.descartar(CLIENTE.id, d);
    this.aviso.mostrar(TEXTOS.avisoDescarte(CLIENTE.nombre), () => this.misiones.restaurar(CLIENTE.id));
    this.avisoDescarte = this.aviso.actual()?.id ?? null;
  }

  /** «Deshacer» de la caja: usa el del aviso si sigue visible; si no, restaura la misión. */
  protected deshacerDescarte(): void {
    if (this.avisoDescarte !== null && this.aviso.actual()?.id === this.avisoDescarte) this.aviso.deshacer();
    else this.misiones.restaurar(CLIENTE.id);
    this.avisoDescarte = null;
  }
}
