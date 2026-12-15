import { computed, Injectable, signal } from '@angular/core';
import { guardarLocal, leerLocal } from '@core/utils/safe-storage';
import { HOY } from '../../data/conversaciones.mock';
import {
  DECISIONES,
  DIAS_OBSERVACION,
  MotivoMision,
  ParteId,
  PARTES_ESTRATEGIA,
  VIGENCIA_MISION_DIAS,
} from '../constants/textos';
import {
  ValorAlternativas,
  ValorCliente,
  ValorConversacion,
  ValorDecision,
} from '../interfaces/valores';

const CLAVE = 'nc-estrategia-lab-v1';
const DIA_MS = 86_400_000;
/** Asesor ficticio del DesignLab */
export const ASESOR_ESTRATEGIA = 'Juan';

/** La misión de prueba: el contrato de entrada del journey, como una Dali_Signal de origen «laboratorio» */
export interface MisionEstrategia {
  id: string;
  motivo: MotivoMision;
  /** Contratos relacionados (vacío: todos los del cliente) */
  contratos: string[];
  asesor: string;
  origen: 'laboratorio';
  /** yyyy-mm-dd */
  fecha: string;
  vence: string;
}

/** La decisión registrada al cerrar: la conversación queda en seguimiento y en solo lectura */
export interface DecisionRegistrada {
  codigoDecision: string;
  codigosPasos: string[];
  fechaSeguimiento: string | null;
  notas: string | null;
  /** yyyy-mm-dd */
  registradaEn: string;
  /** Fin de la ventana de observación (yyyy-mm-dd) */
  segHasta: string;
  /** Acción que deja la decisión (Recomendación Profesional vinculada o pendiente); null si no aplica */
  accion: { actionType: string; label: string } | null;
}

/** Una conversación del journey (una por misión de prueba) */
export interface EstadoEstrategia {
  mision: MisionEstrategia | null;
  /** Parte abierta */
  actual: ParteId;
  /** Partes vistas: en el espacio de trabajo libre, una parte vista cuenta como revisada */
  visitadas: ParteId[];
  /** «¿Qué lo lleva a revisar su inversión?» (Situación); arranca con el de la misión */
  motivo: MotivoMision | null;
  cliente: ValorCliente;
  alternativas: ValorAlternativas;
  conversacion: ValorConversacion;
  decision: ValorDecision;
  registrada: DecisionRegistrada | null;
  /** Segundos que estuvo abierta (suma de las veces que se abrió) */
  segundos: number;
  /** Ya respondió la encuesta de experiencia («Calificar experiencia» deja de ofrecerse) */
  calificada: boolean;
}

export interface CierreInput {
  codigoDecision: string;
  codigosPasos: string[];
  fechaSeguimiento: string | null;
  notas: string | null;
}

const iso = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const masDias = (base: Date, dias: number): string => iso(new Date(base.getTime() + dias * DIA_MS));

export function estadoInicial(): EstadoEstrategia {
  return {
    mision: null,
    actual: 'situacion',
    visitadas: [],
    motivo: null,
    cliente: { confirmados: [], notaCliente: '' },
    alternativas: {
      camino: null,
      mezcla: null,
      gestion: null,
      parcial: null,
      propuesta: {},
      ventana: '3a',
    },
    conversacion: { usadas: [], notas: '' },
    decision: { decision: null, pasos: [], fechaSeguimiento: '', notas: '', rp: null },
    registrada: null,
    segundos: 0,
    calificada: false,
  };
}

/** Partes revisadas: vistas, salvo la Decisión, que se completa al registrarla */
export function partesCompletas(st: EstadoEstrategia): Set<ParteId> {
  return new Set<ParteId>(
    PARTES_ESTRATEGIA.map((p) => p.id).filter((id) =>
      id === 'decision' ? st.registrada !== null : st.visitadas.includes(id),
    ),
  );
}

/** Lo guardado antes de quitar un paso (p. ej. «Portafolio», ahora dentro de Situación) vuelve a un paso que existe */
function normalizar(c: Partial<EstadoEstrategia>): EstadoEstrategia {
  const e = { ...estadoInicial(), ...c };
  const existe = (id: string) => PARTES_ESTRATEGIA.some((p) => p.id === id);
  return {
    ...e,
    actual: existe(e.actual) ? e.actual : 'situacion',
    visitadas: e.visitadas.filter(existe),
  };
}

function leer(): EstadoEstrategia[] {
  const crudo = leerLocal(CLAVE);
  if (!crudo) return [];
  try {
    const lista = JSON.parse(crudo) as Partial<EstadoEstrategia>[];
    return Array.isArray(lista) ? lista.map(normalizar) : [];
  } catch {
    return [];
  }
}

/**
 * Las conversaciones del journey «Revisión de estrategia de inversión» (laboratorio): cada una con su misión de
 * prueba, la parte abierta, las partes vistas, lo que el asesor deja en cada parte y la decisión registrada. Como en el
 * laboratorio de Lovable, quedan en este navegador (localStorage) y sobreviven a «Salir»: `providedIn: 'root'`. La
 * primera de la lista es la más reciente; solo una puede estar abierta (sin decisión registrada). Cero I/O fuera del
 * almacenamiento local.
 */
@Injectable({ providedIn: 'root' })
export class EstrategiaStore {
  private readonly _lista = signal<EstadoEstrategia[]>(leer());
  /** La conversación que se ve en el journey (índice en la lista) */
  private readonly _viendo = signal(0);

  /** Conversaciones, la más reciente primero */
  readonly conversaciones = this._lista.asReadonly();
  /** Índice de la conversación que se ve en el journey */
  readonly viendo = this._viendo.asReadonly();
  /** La conversación que se ve en el journey */
  readonly st = computed(() => this._lista()[this._viendo()] ?? estadoInicial());

  readonly mision = computed(() => this.st().mision);
  readonly actual = computed(() => this.st().actual);
  readonly visitadas = computed(() => this.st().visitadas);
  /** Motivo de la revisión: el elegido en Situación o, si no, el de la misión */
  readonly motivo = computed(() => this.st().motivo ?? this.st().mision?.motivo ?? null);
  readonly registrada = computed(() => this.st().registrada);
  /** Con la decisión registrada, la conversación queda en solo lectura */
  readonly soloLectura = computed(() => this.st().registrada !== null);
  readonly cliente = computed(() => this.st().cliente);
  readonly alternativas = computed(() => this.st().alternativas);
  readonly conversacion = computed(() => this.st().conversacion);
  readonly decision = computed(() => this.st().decision);
  /** Día en que empezó la conversación (yyyy-mm-dd): una Recomendación Profesional anterior no respalda la decisión */
  readonly desde = computed(() => this.st().mision?.fecha ?? iso(HOY));
  readonly completas = computed(() => partesCompletas(this.st()));

  // Resultados de la nueva estrategia (paso 3): «Continuar» se activa al verlos. Solo en la sesión, sin guardar
  private readonly _huellaResultados = signal<string | null>(null);
  private readonly _resultadosVistos = signal<string | null>(null);
  /** Ya se vieron los resultados de la estrategia que se muestra (si cambia la estrategia, hay que verlos de nuevo) */
  readonly resultadosVistos = computed(
    () => this._huellaResultados() !== null && this._huellaResultados() === this._resultadosVistos(),
  );
  /** La estrategia que se muestra en el resultado; null si no hay resultado en pantalla */
  marcarHuellaResultados(h: string | null): void {
    this._huellaResultados.set(h);
  }
  /** Se abrió la presentación de resultados de esa estrategia */
  marcarResultadosVistos(h: string): void {
    this._resultadosVistos.set(h);
  }

  /** La conversación en curso (misión de prueba sin decisión registrada), si hay */
  readonly enCurso = computed(() => {
    const c = this._lista()[0];
    return c?.mision && !c.registrada ? c : null;
  });

  /** Crea la misión de prueba (vigente 30 días, sobre todos los contratos) y deja lista su conversación en Cliente */
  crearMision(motivo: MotivoMision): void {
    const fecha = iso(HOY);
    const nueva: EstadoEstrategia = {
      ...estadoInicial(),
      motivo,
      mision: {
        id: `lab-${Date.now().toString(36)}`,
        motivo,
        contratos: [],
        asesor: ASESOR_ESTRATEGIA,
        origen: 'laboratorio',
        fecha,
        vence: masDias(HOY, VIGENCIA_MISION_DIAS),
      },
    };
    // Una sola conversación abierta: la que estuviera en curso se reemplaza
    const resto = this._lista().filter((c) => c.registrada);
    this._viendo.set(0);
    this.guardarLista([nueva, ...resto]);
  }

  /** Abre en el journey la conversación en curso */
  verEnCurso(): void {
    if (this.enCurso()) this._viendo.set(0);
  }

  /** Abre en el journey una conversación de la lista (las cerradas, en solo lectura) */
  ver(i: number): void {
    if (this._lista()[i]) this._viendo.set(i);
  }

  /** Abre una parte (navegación libre: cualquiera, en cualquier orden); verla la marca como revisada */
  ir(parte: ParteId): void {
    this.actualizar((st) => this.conVisita({ ...st, actual: parte }, parte));
  }

  /** Marca la parte abierta como vista (al abrir el journey) */
  visitarActual(): void {
    this.actualizar((st) => this.conVisita(st, st.actual));
  }

  /** Suma el tiempo que estuvo abierto el journey */
  sumarSegundos(segundos: number): void {
    this.actualizar((st) => ({ ...st, segundos: st.segundos + Math.max(0, segundos) }));
  }

  /** Respondió la encuesta de experiencia de una conversación cerrada */
  calificar(i: number): void {
    const lista = this._lista();
    if (!lista[i]?.registrada) return;
    this.guardarLista(lista.map((c, j) => (j === i ? { ...c, calificada: true } : c)));
  }

  cambiarMotivo(motivo: MotivoMision): void {
    this.siAbierta((st) => ({ ...st, motivo }));
  }

  cambiarCliente(v: ValorCliente): void {
    this.siAbierta((st) => ({ ...st, cliente: v }));
  }

  cambiarAlternativas(v: ValorAlternativas): void {
    this.siAbierta((st) => ({ ...st, alternativas: v }));
  }

  cambiarConversacion(v: ValorConversacion): void {
    this.siAbierta((st) => ({ ...st, conversacion: v }));
  }

  cambiarDecision(v: ValorDecision): void {
    this.siAbierta((st) => ({ ...st, decision: v }));
  }

  /**
   * Registra la decisión: la conversación queda cerrada y en seguimiento (90 días, o hasta la fecha de seguimiento si
   * es posterior). Si la decisión cambia la asignación, queda la Recomendación Profesional vinculada o «pendiente».
   */
  registrarDecision(input: CierreInput): void {
    if (!input.codigoDecision) return;
    this.siAbierta((st) => {
      const opcion = DECISIONES.find((d) => d.code === input.codigoDecision);
      const rp = st.decision.rp;
      const accion =
        opcion?.action?.actionType === 'recomendacion-profesional'
          ? {
              actionType: 'recomendacion-profesional',
              label: rp
                ? `Recomendación Profesional ${rp.folio ?? ''} vinculada`
                    .replace(/\s+/g, ' ')
                    .trim()
                : 'Pendiente de Recomendación Profesional',
            }
          : null;
      // Como WealthPlanning: hasta la fecha de seguimiento elegida o, sin ella, la ventana de observación
      const segHasta = input.fechaSeguimiento || masDias(HOY, DIAS_OBSERVACION);
      return {
        ...st,
        decision: {
          ...st.decision,
          decision: input.codigoDecision,
          pasos: input.codigosPasos,
          fechaSeguimiento: input.fechaSeguimiento ?? '',
          notas: input.notas ?? '',
        },
        registrada: {
          ...input,
          registradaEn: iso(HOY),
          segHasta,
          accion,
        },
      };
    });
  }

  /** Borra las conversaciones del laboratorio */
  reiniciar(): void {
    this._viendo.set(0);
    this.guardarLista([]);
  }

  private conVisita(st: EstadoEstrategia, parte: ParteId): EstadoEstrategia {
    return st.visitadas.includes(parte) ? st : { ...st, visitadas: [...st.visitadas, parte] };
  }

  private siAbierta(f: (st: EstadoEstrategia) => EstadoEstrategia): void {
    if (!this.soloLectura()) this.actualizar(f);
  }

  private actualizar(f: (st: EstadoEstrategia) => EstadoEstrategia): void {
    const i = this._viendo();
    const lista = this._lista();
    const st = lista[i];
    if (!st?.mision) return;
    const nuevo = f(st);
    if (nuevo === st) return;
    this.guardarLista(lista.map((c, j) => (j === i ? nuevo : c)));
  }

  private guardarLista(lista: EstadoEstrategia[]): void {
    this._lista.set(lista);
    guardarLocal(CLAVE, JSON.stringify(lista));
  }
}
