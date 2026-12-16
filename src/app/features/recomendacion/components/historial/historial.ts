import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  OnInit,
  signal,
  untracked,
} from '@angular/core';
import { AvisoStore } from '@core/state/aviso.store';
import { SinDatos } from '@features/monitor/components/comunes/sin-datos/sin-datos';
import { TEXTOS } from '../../constants/textos';
import type {
  AperturaAsistente,
  RecomendacionRp,
  VistaRecomendacion,
} from '../../interfaces/recomendacion';
import { RecomendacionStore } from '../../state/recomendacion.store';
import { type RolRp, RolRpStore } from '../../state/rol-rp.store';
import { buscarEnHistorial, FiltroPeriodo, filtrarPorPeriodo } from '../../utils/detalle-historial';
import { RpAsistente } from '../asistente/asistente';
import { RpIcono } from '../comunes/icono/icono';
import { AccionModalRp, RpModalAviso } from '../comunes/modal-aviso/modal-aviso';
import { RpVacio } from '../comunes/vacio/vacio';
import { RpDetalle } from '../detalle/detalle';
import { RpLista } from './lista/lista';
import { RpPortada } from './portada/portada';

/** Lo que tarda en «responder» el PDF o el correo (en producción, el servicio): el botón queda deshabilitado */
const ESPERA_MS = 800;

/**
 * Recomendación profesional (`app-generate-recommendation` de producción): el historial con su detalle y el
 * asistente para una nueva.
 * - `vista="cliente"` (pestaña de la ficha): las del cliente; sin ninguna, solo el estado vacío.
 * - `vista="asesor"` (página del menú): las de futuros clientes, con buscador; sin ninguna, la portada.
 *
 * Como producción, al entrar, al cerrar el asistente y al eliminar se selecciona la más reciente del periodo.
 */
export type PestanaRp = 'nuevos' | 'pendientes';
const esPendiente = (r: RecomendacionRp) => r.estado === 'PendienteAprobacion';

@Component({
  selector: 'nc-rp-historial',
  imports: [RpAsistente, RpDetalle, RpIcono, RpLista, RpModalAviso, RpPortada, RpVacio, SinDatos],
  templateUrl: './historial.html',
  styleUrl: './historial.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpHistorial implements OnInit {
  readonly vista = input.required<VistaRecomendacion>();
  /** Recomendación a abrir al llegar (query param `?rp=`, p. ej. desde una notificación de aprobación pendiente) */
  readonly rp = input<string>();

  private readonly store = inject(RecomendacionStore);
  protected readonly rolStore = inject(RolRpStore);
  private readonly avisos = inject(AvisoStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly textos = TEXTOS;
  protected readonly accionesEliminar: readonly AccionModalRp[] = [
    { id: 'cancelar', etiqueta: TEXTOS.eliminar.cancelar, tipo: 'secondary' },
    { id: 'eliminar', etiqueta: TEXTOS.eliminar.confirmar, tipo: 'primary' },
  ];

  protected readonly periodo = signal<FiltroPeriodo>('all');
  /** Menú: pestaña del historial (clientes nuevos o aprobaciones pendientes) */
  protected readonly pestana = signal<PestanaRp>('nuevos');
  protected readonly termino = signal('');
  protected readonly seleccionadaId = signal<string | null>(null);
  protected readonly apertura = signal<AperturaAsistente | null>(null);
  protected readonly porEliminar = signal<RecomendacionRp | null>(null);
  protected readonly descargando = signal(false);
  protected readonly enviando = signal(false);

  protected readonly esAsesor = computed(() => this.vista() === 'asesor');
  /** Pestaña de la ficha vista como la operativa (selector del laboratorio) */
  protected readonly esOperativa = computed(() => !this.esAsesor() && this.rolStore.rol() === 'operativa');
  /** Todo el historial de la vista, sin filtros */
  protected readonly historial = computed(() => this.store.historial(this.vista()));
  /** Menú: cuántas hay en cada pestaña */
  protected readonly pestanas = computed(() => {
    const h = this.historial();
    return [
      { id: 'nuevos' as const, etiqueta: 'Clientes nuevos', n: h.filter((r) => !r.clienteSkandia).length },
      { id: 'pendientes' as const, etiqueta: 'Aprobaciones pendientes', n: h.filter(esPendiente).length },
    ];
  });
  /** Menú: lo de la pestaña elegida; en la ficha, todo */
  private readonly dePestana = computed(() => {
    const h = this.historial();
    if (!this.esAsesor()) return h;
    return this.pestana() === 'pendientes' ? h.filter(esPendiente) : h.filter((r) => !r.clienteSkandia);
  });
  private readonly enPeriodo = computed(() =>
    filtrarPorPeriodo(this.dePestana(), this.periodo(), Date.now()),
  );
  /** Lo que muestra la lista: el periodo y, desde el menú, el buscador */
  protected readonly visibles = computed(() =>
    this.esAsesor() ? buscarEnHistorial(this.enPeriodo(), this.termino()) : this.enPeriodo(),
  );
  protected readonly seleccionada = computed(() => {
    const id = this.seleccionadaId();
    return id ? this.store.detalle(id) : null;
  });

  constructor() {
    // Llegar con `?rp=` (o cambiarlo estando aquí) abre esa recomendación: como asesor, sin filtros y sin asistente.
    effect(() => {
      const id = this.rp();
      if (!id) return;
      untracked(() => {
        if (!this.historial().some((r) => r.id === id)) return;
        this.apertura.set(null);
        this.rolStore.cambiar('asesor');
        const r = this.historial().find((x) => x.id === id);
        if (r && esPendiente(r)) this.pestana.set('pendientes');
        else if (r && !r.clienteSkandia) this.pestana.set('nuevos');
        this.periodo.set('all');
        this.termino.set('');
        this.seleccionadaId.set(id);
        // Se lleva la vista hasta la recomendación (en la ficha queda debajo de los saldos)
        afterNextRender(() => this.host.nativeElement.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), {
          injector: this.injector,
        });
      });
    });
  }

  ngOnInit(): void {
    if (!this.seleccionadaId()) this.seleccionarMasReciente();
  }

  /** Selector del laboratorio «Ver como»: cierra el asistente abierto y vuelve a la más reciente */
  protected verComo(rol: RolRp): void {
    if (this.rolStore.rol() === rol) return;
    this.apertura.set(null);
    this.rolStore.cambiar(rol);
    this.seleccionarMasReciente();
  }

  protected cambiarPestana(p: PestanaRp): void {
    if (p === this.pestana()) return;
    this.pestana.set(p);
    this.seleccionarMasReciente();
  }

  protected alBuscar(e: Event): void {
    this.termino.set((e.target as HTMLInputElement).value);
  }

  protected nueva(): void {
    this.apertura.set({ tipo: 'nueva' });
  }

  protected editar(id: string): void {
    this.apertura.set({ tipo: 'editar', id });
  }

  /** Lo guardado (también un borrador a medias) ya está en el store: solo se vuelve a la más reciente */
  protected alCerrarAsistente(): void {
    this.apertura.set(null);
    this.seleccionarMasReciente();
  }

  /** «Ver toda la recomendación» abre el asistente en solo lectura */
  protected ver(): void {
    const id = this.seleccionadaId();
    if (id) this.apertura.set({ tipo: 'ver', id });
  }

  protected descargar(): void {
    if (this.descargando()) return;
    this.descargando.set(true);
    this.esperar(() => {
      this.descargando.set(false);
      this.avisos.mostrar(TEXTOS.avisos.sinDescargas);
    });
  }

  protected enviar(): void {
    if (this.enviando()) return;
    this.enviando.set(true);
    this.esperar(() => {
      this.enviando.set(false);
      this.avisos.mostrar(TEXTOS.avisos.correoEnviado);
    });
  }

  protected pedirEliminar(r: RecomendacionRp): void {
    this.porEliminar.set(r);
  }

  /** Respuesta de la modal de confirmación: borrado lógico (solo borradores) */
  protected alResponderEliminar(accion: string): void {
    const r = this.porEliminar();
    this.porEliminar.set(null);
    if (accion !== 'eliminar' || !r) return;
    if (this.store.eliminar(r.id)) {
      this.avisos.mostrar(TEXTOS.avisos.eliminada);
      this.seleccionarMasReciente();
    }
  }

  private seleccionarMasReciente(): void {
    this.seleccionadaId.set(this.enPeriodo()[0]?.id ?? null);
  }

  private esperar(fn: () => void): void {
    const timer = setTimeout(() => {
      quitar();
      fn();
    }, ESPERA_MS);
    const quitar = this.destroyRef.onDestroy(() => clearTimeout(timer));
  }
}
