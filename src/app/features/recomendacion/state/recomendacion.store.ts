import { computed, Injectable, signal } from '@angular/core';
import { ASESOR_RP, CLIENTE_FICHA_RP, RECOMENDACIONES_MOCK } from '../data/recomendaciones.mock';
import type {
  DecisionCliente,
  RecomendacionRp,
  RespuestasRp,
  TipoCliente,
  VistaRecomendacion,
} from '../interfaces/recomendacion';

const VACIAS: RespuestasRp = {
  identification: null,
  survey: null,
  categorization: null,
  selection: null,
  distribution: null,
};

const ahora = () => new Date().toISOString().slice(0, 19);

/**
 * Las recomendaciones profesionales del laboratorio, en memoria (sobreviven a la navegación dentro de la sesión).
 * - La pestaña de la ficha ve las del cliente de la ficha (Óscar).
 * - La página del menú ve las del asesor sin ficha de cliente (futuros clientes).
 * El asistente crea y guarda paso por paso; solo un borrador se edita o se elimina. Sin I/O.
 */
@Injectable({ providedIn: 'root' })
export class RecomendacionStore {
  private readonly _registros = signal<readonly RecomendacionRp[]>(RECOMENDACIONES_MOCK);
  private consecutivo = 600;

  readonly registros = this._registros.asReadonly();

  /** Las del cliente de la ficha */
  readonly delCliente = computed(() =>
    this._registros().filter(
      (r) => r.clienteSkandia && r.respuestas.identification?.clientDocNumber === CLIENTE_FICHA_RP.numeroDoc,
    ),
  );

  /**
   * Página del menú (Afiliaciones): las de futuros clientes que crea ahí y también las de clientes existentes creadas
   * desde la ficha (solo para consultarlas o aprobarlas: desde el menú no se crean para clientes existentes)
   */
  readonly delAsesor = computed(() => this._registros());

  /** Documentos de los clientes de Skandia (los de la ficha): desde el menú no se crean recomendaciones para ellos */
  readonly documentosSkandia = computed(
    () =>
      new Set(
        this._registros()
          .filter((r) => r.clienteSkandia)
          .map((r) => r.respuestas.identification?.clientDocNumber ?? '')
          .filter(Boolean),
      ),
  );

  historial(vista: VistaRecomendacion): readonly RecomendacionRp[] {
    return vista === 'cliente' ? this.delCliente() : this.delAsesor();
  }

  detalle(id: string): RecomendacionRp | null {
    return this._registros().find((r) => r.id === id) ?? null;
  }

  /** Abre un borrador nuevo (paso 1 del asistente) y devuelve su id */
  crear(vista: VistaRecomendacion, tipoCliente: TipoCliente, respuestas: Partial<RespuestasRp>): RecomendacionRp {
    this.consecutivo += 1;
    const r: RecomendacionRp = {
      id: `rp-${this.consecutivo}`,
      folio: `RP-2026-000${this.consecutivo}`,
      creada: ahora(),
      modificada: ahora(),
      estado: 'Borrador',
      asesor: ASESOR_RP.nombre,
      clienteSkandia: vista === 'cliente',
      tipoCliente,
      respuestas: { ...VACIAS, ...respuestas },
    };
    this._registros.update((rs) => [r, ...rs]);
    return r;
  }

  /** Guarda uno o varios pasos de un borrador */
  guardar(id: string, respuestas: Partial<RespuestasRp>, tipoCliente?: TipoCliente): void {
    this._registros.update((rs) =>
      rs.map((r) =>
        r.id === id && r.estado === 'Borrador'
          ? {
              ...r,
              tipoCliente: tipoCliente ?? r.tipoCliente,
              modificada: ahora(),
              respuestas: { ...r.respuestas, ...respuestas },
            }
          : r,
      ),
    );
  }

  /** «Guardar y finalizar» del último paso */
  finalizar(id: string): void {
    this._registros.update((rs) =>
      rs.map((r) => (r.id === id && r.estado === 'Borrador' ? { ...r, estado: 'Finalizada', modificada: ahora() } : r)),
    );
  }

  /** La operativa la envía a un asesor de su agencia: queda pendiente de aprobación */
  enviarAAprobacion(id: string, remitente: string, asignadoA: string): boolean {
    const r = this.detalle(id);
    if (!r || r.estado !== 'Borrador') return false;
    this._registros.update((rs) =>
      rs.map((x) =>
        x.id === id
          ? { ...x, estado: 'PendienteAprobacion', asesor: remitente, asignadoA, modificada: ahora() }
          : x,
      ),
    );
    return true;
  }

  /** «Guardar» en la revisión del asesor: guarda los cambios y la recomendación sigue pendiente de aprobación */
  guardarCambiosPendiente(id: string, respuestas: Partial<RespuestasRp>): boolean {
    const r = this.detalle(id);
    if (!r || r.estado !== 'PendienteAprobacion') return false;
    this._registros.update((rs) =>
      rs.map((x) =>
        x.id === id ? { ...x, modificada: ahora(), respuestas: { ...x.respuestas, ...respuestas } } : x,
      ),
    );
    return true;
  }

  /** «Aprobar recomendación» (revisión de una pendiente de aprobación): queda finalizada, lista para radicar */
  aprobar(id: string, respuestas?: Partial<RespuestasRp>): boolean {
    const r = this.detalle(id);
    if (!r || r.estado !== 'PendienteAprobacion') return false;
    this._registros.update((rs) =>
      rs.map((x) =>
        x.id === id
          ? {
              ...x,
              estado: 'Finalizada',
              modificada: ahora(),
              respuestas: respuestas ? { ...x.respuestas, ...respuestas } : x.respuestas,
            }
          : x,
      ),
    );
    return true;
  }

  /** Borrado lógico: solo los borradores */
  eliminar(id: string): boolean {
    const r = this.detalle(id);
    if (!r || r.estado !== 'Borrador') return false;
    this._registros.update((rs) => rs.filter((x) => x.id !== id));
    return true;
  }
}

/** La decisión del cliente (null sin el paso de selección: producción la deja vacía) */
export const decisionDe = (r: RecomendacionRp): DecisionCliente | null =>
  !r.respuestas.selection ? null : r.respuestas.selection.clientDecision === 'accepted' ? 'Aceptada' : 'NoAceptada';

/** Nombre del cliente de una recomendación */
export const nombreClienteDe = (r: RecomendacionRp): string =>
  [r.respuestas.identification?.clientFirstName, r.respuestas.identification?.clientLastName]
    .filter(Boolean)
    .join(' ');
