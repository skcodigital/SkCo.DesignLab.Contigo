import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  type OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { AvisoStore } from '@core/state/aviso.store';
import { TEXTOS_ASISTENTE } from '../../constants/textos-asistente';
import { ASESOR_RP, CLIENTE_FICHA_RP, OPERATIVA_RP } from '../../data/recomendaciones.mock';
import type { AperturaAsistente, VistaRecomendacion } from '../../interfaces/recomendacion';
import { AsistenteStore } from '../../state/asistente.store';
import { RecomendacionStore } from '../../state/recomendacion.store';
import { RolRpStore } from '../../state/rol-rp.store';
import { guardarDistribucion, guardarPaso, respuestasDelAsistente } from '../../utils/guardado-asistente';
import { type AccionModalRp, RpModalAviso } from '../comunes/modal-aviso/modal-aviso';
import { RpIconoAsistente } from './icono/icono';
import { RpModal } from './modal/modal';
import { RpPasoCategorizacion } from './pasos/categorizacion/categorizacion';
import { RpPasoDistribucion } from './pasos/distribucion/distribucion';
import { RpPasoEncuesta } from './pasos/encuesta/encuesta';
import { RpPasoIdentificacion } from './pasos/identificacion/identificacion';
import { RpPasoRecomendacion } from './pasos/recomendacion/recomendacion';
import { RpPie } from './pie/pie';
import { RpRiel } from './riel/riel';

type Confirmacion = 'descartar' | 'descartarCambios' | 'finalizar' | 'enviar' | 'aprobar';

/**
 * Asistente de 5 pasos de la recomendación profesional, en su propia modal (como el wizard de producción).
 * - `apertura`: nueva, precargada desde otra (crea una nueva, modal mediana), editando un borrador o solo para ver.
 * - `vista`: desde la ficha (cliente de Skandia, precargado) o desde el menú (futuro cliente).
 * - `cerrar`: al cerrar o descartar; `guardada` dice si llegó a «Guardar y finalizar». Cada «Continuar» guarda su
 *   paso en `RecomendacionStore` (también un borrador a medias), así que el historial se actualiza solo.
 */
@Component({
  selector: 'nc-rp-asistente',
  imports: [
    RpModal,
    RpModalAviso,
    RpIconoAsistente,
    RpRiel,
    RpPie,
    RpPasoIdentificacion,
    RpPasoEncuesta,
    RpPasoCategorizacion,
    RpPasoRecomendacion,
    RpPasoDistribucion,
  ],
  templateUrl: './asistente.html',
  styleUrl: './asistente.scss',
  providers: [AsistenteStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpAsistente implements OnInit {
  readonly apertura = input.required<AperturaAsistente>();
  readonly vista = input.required<VistaRecomendacion>();
  readonly cerrar = output<{ guardada: boolean }>();

  protected readonly estado = inject(AsistenteStore);
  private readonly recomendaciones = inject(RecomendacionStore);
  private readonly avisos = inject(AvisoStore);
  private readonly rol = inject(RolRpStore);
  /** La operativa (solo en la ficha): asigna un asesor y envía a aprobación en vez de finalizar */
  protected readonly operativa = computed(() => this.vista() === 'cliente' && this.rol.rol() === 'operativa');
  private readonly area = viewChild<ElementRef<HTMLElement>>('area');

  /** Precargar desde otra abre la modal mediana (`lg`); las demás, la grande (`xl`) */
  protected readonly tamano = computed(() => (this.apertura().tipo === 'precargada' ? 'lg' : 'xl'));
  protected readonly clicables = computed<ReadonlySet<number>>(
    () => new Set(this.estado.pasosVisibles().filter((p) => this.estado.esClicable(p))),
  );
  /** El resumen de pendientes al intentar avanzar (identificación y encuesta marcan cada campo) */
  protected readonly mostrarPendientes = computed(() => {
    const paso = this.estado.paso();
    return (
      !this.estado.soloVer() &&
      this.estado.intentoContinuar() &&
      this.estado.erroresDelPaso().length > 0 &&
      paso !== 0 &&
      paso !== 1
    );
  });

  /** Se está revisando una recomendación pendiente de aprobación («Revisar y aprobar» del historial) */
  protected readonly aprobable = computed(() => {
    const a = this.apertura();
    return (
      !this.operativa() &&
      a.tipo === 'ver' &&
      this.recomendaciones.detalle(a.id)?.estado === 'PendienteAprobacion'
    );
  });

  /** Quién envió la recomendación pendiente para aprobar */
  protected readonly remitente = computed(() => {
    const a = this.apertura();
    return a.tipo === 'ver' ? (this.recomendaciones.detalle(a.id)?.asesor ?? '') : '';
  });

  /** Respuestas al abrir la revisión, para saber si el asesor cambió algo */
  private inicialRevision = '';
  protected readonly hayCambios = computed(
    () => this.estado.revision() && JSON.stringify(respuestasDelAsistente(this.estado)) !== this.inicialRevision,
  );

  protected readonly confirmacion = signal<Confirmacion | null>(null);
  /** Modal de éxito al enviar a aprobación (operativa) o al aprobar (asesor); al cerrarla se cierra el asistente */
  protected readonly exito = signal<{ titulo: string; descripcion: string } | null>(null);
  protected readonly accionesExito: readonly AccionModalRp[] = [
    { id: 'entendido', etiqueta: TEXTOS_ASISTENTE.exito.entendido, tipo: 'primary' },
  ];
  protected readonly textosConfirmacion = computed(() => {
    const c = this.confirmacion();
    if (!c) return null;
    if (c === 'enviar') return TEXTOS_ASISTENTE.confirmaciones.enviar(this.estado.identificacion().advisorName);
    return TEXTOS_ASISTENTE.confirmaciones[c];
  });
  protected readonly accionesConfirmacion = computed<AccionModalRp[]>(() => {
    const t = this.textosConfirmacion();
    return t
      ? [
          { id: 'seguir', etiqueta: t.seguir, tipo: 'secondary' },
          { id: 'confirmar', etiqueta: t.confirmar, tipo: 'primary' },
        ]
      : [];
  });

  constructor() {
    // Cada paso arranca arriba
    afterRenderEffect(() => {
      this.estado.paso();
      const area = this.area()?.nativeElement;
      if (area) area.scrollTop = 0;
    });
  }

  ngOnInit(): void {
    const a = this.apertura();
    const id = a.tipo === 'nueva' ? null : a.tipo === 'precargada' ? a.desdeId : a.id;
    const guardada = id ? this.recomendaciones.detalle(id) : null;
    if (guardada) {
      this.estado.precargar(guardada.respuestas);
      if (a.tipo === 'editar') this.estado.registrarBorrador(guardada.id);
    }
    // «Revisar y aprobar» deja editar; «Ver» es solo lectura
    if (this.operativa()) this.estado.activarOperativa();
    if (a.tipo === 'ver' && guardada?.estado === 'PendienteAprobacion' && !this.operativa()) this.estado.activarRevision();
    else if (a.tipo === 'ver') this.estado.activarSoloVer();
    // Lo que Contigo ya conoce queda de solo lectura, también al precargar, editar o ver
    this.estado.precargarDesdeContigo({
      cliente: this.vista() === 'cliente' ? { ...CLIENTE_FICHA_RP } : null,
      // La operativa no es el asesor: lo elige entre los de su agencia en la identificación
      asesor: this.operativa()
        ? { nombre: '', documento: '', correo: '' }
        : { nombre: ASESOR_RP.nombre, documento: ASESOR_RP.documento, correo: ASESOR_RP.correo },
    });
    // Desde el menú no se crean recomendaciones de clientes existentes (las de ellos se crean en la ficha)
    if (this.vista() === 'asesor' && !guardada?.clienteSkandia) {
      this.estado.bloquearDocumentos(new Set([CLIENTE_FICHA_RP.numeroDoc, ...this.recomendaciones.documentosSkandia()]));
    }
    // La operativa recibe también la evidencia: su correo viene por defecto
    if (this.operativa()) this.estado.cambiarIdentificacion('operativeEmail', OPERATIVA_RP.correo);
    if (this.estado.revision()) this.inicialRevision = JSON.stringify(respuestasDelAsistente(this.estado));
  }

  /** Guarda el paso que se deja y pasa al siguiente (en «Ver» solo navega) */
  protected continuar(): void {
    const e = this.estado;
    if (e.esUltimoPaso()) return;
    if (e.soloVer()) {
      e.avanzar();
      return;
    }
    if (e.erroresDelPaso().length) {
      e.marcarIntentoContinuar(true);
      return;
    }
    e.marcarIntentoContinuar(false);
    // En la revisión los cambios se guardan al aprobar
    if (!e.revision()) guardarPaso(e, this.recomendaciones, this.vista());
    e.avanzar();
  }

  /** «Guardar»: la distribución queda en el borrador */
  protected guardarBorrador(): void {
    // Revisión del asesor: guarda los cambios sin aprobar
    const a = this.apertura();
    if (this.estado.revision() && a.tipo === 'ver') {
      if (this.hayCambios()) this.recomendaciones.guardarCambiosPendiente(a.id, respuestasDelAsistente(this.estado));
      this.avisos.mostrar(TEXTOS_ASISTENTE.avisos.cambiosGuardados);
      this.cerrar.emit({ guardada: true });
      return;
    }
    guardarDistribucion(this.estado, this.recomendaciones, this.vista(), false);
    this.avisos.mostrar(TEXTOS_ASISTENTE.avisos.borrador);
    this.cerrar.emit({ guardada: false });
  }

  /** «Guardar y finalizar»: exige todos los pasos completos y confirma (después ya no se edita) */
  protected finalizar(): void {
    const errores = this.estado.errores();
    if (errores.length) {
      this.estado.marcarIntentoEnviar();
      const pasos = [...new Set(errores.map((e) => e.paso))].sort((a, b) => a - b);
      this.avisos.mostrar(
        TEXTOS_ASISTENTE.avisos.pasosConErrores(
          pasos.map((p) => TEXTOS_ASISTENTE.pasos[p]).join(', '),
        ),
      );
      return;
    }
    this.confirmacion.set(this.operativa() ? 'enviar' : 'finalizar');
  }

  /** «Aprobar recomendación»: confirma antes de aprobar */
  protected aprobar(): void {
    const errores = this.estado.errores();
    if (errores.length) {
      this.estado.marcarIntentoEnviar();
      const pasos = [...new Set(errores.map((e) => e.paso))].sort((a, b) => a - b);
      this.avisos.mostrar(
        TEXTOS_ASISTENTE.avisos.pasosConErrores(pasos.map((p) => TEXTOS_ASISTENTE.pasos[p]).join(', ')),
      );
      return;
    }
    this.confirmacion.set('aprobar');
  }

  /** La X, Escape o un clic por fuera: confirma si hay algo que se perdería */
  protected cancelar(): void {
    if (this.estado.revision()) {
      if (this.hayCambios()) this.confirmacion.set('descartarCambios');
      else this.cerrar.emit({ guardada: false });
      return;
    }
    if (this.estado.soloVer() || !this.estado.hayProgreso()) {
      this.cerrar.emit({ guardada: false });
      return;
    }
    this.confirmacion.set('descartar');
  }

  protected responderConfirmacion(accion: string): void {
    const confirmacion = this.confirmacion();
    this.confirmacion.set(null);
    if (accion !== 'confirmar') return;
    // Enviar a aprobación o aprobar solo con todos los pasos completos
    if ((confirmacion === 'enviar' || confirmacion === 'aprobar') && this.estado.errores().length) {
      this.estado.marcarIntentoEnviar();
      return;
    }
    if (confirmacion === 'descartar' || confirmacion === 'descartarCambios') {
      this.cerrar.emit({ guardada: false });
    } else if (confirmacion === 'aprobar') {
      const a = this.apertura();
      const cambios = this.hayCambios();
      if (a.tipo === 'ver' && this.recomendaciones.aprobar(a.id, cambios ? respuestasDelAsistente(this.estado) : undefined)) {
        this.exito.set(TEXTOS_ASISTENTE.exito.aprobada(cambios));
      }
    } else if (confirmacion === 'enviar') {
      guardarDistribucion(this.estado, this.recomendaciones, this.vista(), false);
      const id = this.estado.recomendacionId();
      const asesor = this.estado.identificacion().advisorName;
      if (id && this.recomendaciones.enviarAAprobacion(id, OPERATIVA_RP.nombre, asesor)) {
        this.exito.set(TEXTOS_ASISTENTE.exito.enviada(asesor));
      }
    } else if (confirmacion === 'finalizar') {
      guardarDistribucion(this.estado, this.recomendaciones, this.vista(), true);
      this.avisos.mostrar(TEXTOS_ASISTENTE.avisos.finalizada);
      this.cerrar.emit({ guardada: true });
    }
  }

  /** «Entendido» o la X de la modal de éxito */
  protected cerrarExito(): void {
    this.exito.set(null);
    this.cerrar.emit({ guardada: true });
  }
}
