import { computed, Injectable, signal } from '@angular/core';
import type { ObjetivoInversion, PerfilRiesgo, PlazoInversion } from '../data/inversion';
import { FONDOS_FIC, FONDOS_FVP } from '../data/fondos';
import type {
  AlcanceVinculacion,
  DecisionAsistente,
  FilaFondoRp,
  IdentificacionRp,
  RespuestasRp,
  RutaRecomendacion,
} from '../interfaces/recomendacion';
import {
  clasificacionDerivada,
  hayComplejos,
  seleccionados,
  type SeleccionDistribucion,
} from '../utils/categorizacion';
import {
  calcularPerfil,
  encuestaCompleta,
  preguntasEncuesta,
  tipoEmpresa,
} from '../utils/encuesta';
import { llaveFondo } from '../utils/fondos';
import {
  filaVacia,
  hoyIso,
  IDENTIFICACION_VACIA,
  opcionTipoDocumento,
  registroFic,
  registroFvp,
} from '../utils/respuestas-asistente';
import {
  esFastTrack,
  esPersonaJuridica,
  mezclaAsignada,
  nombresFicPj,
  ofertaPj,
  composicionMezcla,
} from '../utils/ruta';
import { validarAsistente } from '../utils/validaciones';

/** Quién está en Contigo al abrir el asistente: el cliente de la ficha (si se abre desde ella) y el asesor */
export interface ContextoAsistente {
  cliente: {
    tipoDoc: string;
    numeroDoc: string;
    nombres: string;
    apellidos: string;
    correo: string;
  } | null;
  asesor: { nombre: string; documento: string; correo: string };
}

const sinLlave = <T>(registro: Record<string, T>, llave: string): Record<string, T> => {
  if (!(llave in registro)) return registro;
  const { [llave]: _, ...resto } = registro;
  return resto;
};

/**
 * Estado del asistente de recomendación profesional (el servicio de estado del asistente de producción): las
 * respuestas de los 5 pasos, lo que se deriva de ellas y sus validaciones. Se provee en el componente del asistente,
 * así que cada apertura empieza limpia. Sin I/O: el asistente guarda en `RecomendacionStore`.
 */
@Injectable()
export class AsistenteStore {
  // Navegación
  private readonly _paso = signal(0);
  /** Pasos por los que ya se pasó: siguen siendo clicables aunque, al volver, hayan quedado incompletos */
  private readonly _visitados = signal<ReadonlySet<number>>(new Set([0]));
  /** Se intentó avanzar con el paso incompleto: resalta los campos */
  private readonly _intentoContinuar = signal(false);
  /** Se intentó finalizar con pasos incompletos: pinta el riel en rojo y libera la navegación */
  private readonly _intentoEnviar = signal(false);
  /** El borrador en RecomendacionStore (nulo hasta guardar la identificación, salvo al editar uno) */
  private readonly _recomendacionId = signal<string | null>(null);
  /** Abierto con «Ver»: nada se edita ni se guarda y todos los pasos se pueden recorrer */
  private readonly _soloVer = signal(false);
  /** «Revisar y aprobar»: se puede editar todo y recorrer los pasos libremente; se guarda al aprobar */
  private readonly _revision = signal(false);
  /** La operativa llena la recomendación y la asigna a un asesor de su agencia */
  private readonly _operativa = signal(false);
  /** Desde el menú: documentos de clientes existentes, para los que no se crean recomendaciones aquí */
  private readonly _documentosBloqueados = signal<ReadonlySet<string>>(new Set());

  // Paso 1 · Identificación
  private readonly _identificacion = signal<IdentificacionRp>({ ...IDENTIFICACION_VACIA });
  private readonly _soloLectura = signal<ReadonlySet<keyof IdentificacionRp>>(new Set());
  // Paso 2 · Encuesta
  private readonly _respuestas = signal<Record<string, string>>({});
  private readonly _perfil = signal<PerfilRiesgo | null>(null);
  // Paso 3 · Categorización
  private readonly _categoria = signal('');
  private readonly _ruta = signal<RutaRecomendacion | ''>('');
  // Paso 4 · Recomendación
  private readonly _plazo = signal<PlazoInversion | ''>('');
  private readonly _objetivo = signal<ObjetivoInversion | ''>('');
  private readonly _decision = signal<DecisionAsistente | ''>('');
  // Paso 5 · Distribución
  private readonly _fvp = signal<Record<string, string>>({});
  private readonly _fic = signal<Record<string, boolean>>({});
  private readonly _otros = signal<readonly FilaFondoRp[]>([filaVacia(), filaVacia()]);
  private readonly _alcance = signal<AlcanceVinculacion>('both');
  private readonly _otrosFic = signal<readonly FilaFondoRp[]>([filaVacia()]);
  private readonly _nombresEspecificos = signal<Record<string, string>>({});
  private readonly _analisisIntegral = signal<Record<string, string>>({});
  private readonly _justificacion = signal('');
  private readonly _requisitos = signal<Record<string, boolean>>({});

  readonly paso = this._paso.asReadonly();
  readonly intentoContinuar = this._intentoContinuar.asReadonly();
  readonly intentoEnviar = this._intentoEnviar.asReadonly();
  readonly recomendacionId = this._recomendacionId.asReadonly();
  readonly soloVer = this._soloVer.asReadonly();
  readonly revision = this._revision.asReadonly();
  readonly operativa = this._operativa.asReadonly();
  /** El documento escrito es de un cliente existente (solo desde el menú) */
  readonly clienteExistente = computed(() =>
    this._documentosBloqueados().has(String(this._identificacion().clientDocNumber ?? '').trim()),
  );
  readonly identificacion = this._identificacion.asReadonly();
  readonly soloLectura = this._soloLectura.asReadonly();
  readonly respuestas = this._respuestas.asReadonly();
  readonly perfil = this._perfil.asReadonly();
  readonly categoria = this._categoria.asReadonly();
  readonly ruta = this._ruta.asReadonly();
  readonly plazo = this._plazo.asReadonly();
  readonly objetivo = this._objetivo.asReadonly();
  readonly decision = this._decision.asReadonly();
  readonly fvp = this._fvp.asReadonly();
  readonly fic = this._fic.asReadonly();
  readonly otros = this._otros.asReadonly();
  readonly otrosFic = this._otrosFic.asReadonly();
  readonly nombresEspecificos = this._nombresEspecificos.asReadonly();
  readonly analisisIntegral = this._analisisIntegral.asReadonly();
  readonly justificacion = this._justificacion.asReadonly();
  readonly requisitos = this._requisitos.asReadonly();

  readonly esPJ = computed(() => esPersonaJuridica(this._identificacion().clientDocType));
  readonly fastTrack = computed(() => esFastTrack(this._ruta() || 'Normal'));
  readonly preguntas = computed(() => preguntasEncuesta(this.esPJ()));
  readonly encuestaCompleta = computed(() =>
    encuestaCompleta(this.preguntas(), this._respuestas()),
  );
  readonly tipoEmpresa = computed(() => (this.esPJ() ? tipoEmpresa(this._respuestas()) : ''));
  readonly mezcla = computed(() => mezclaAsignada(this._perfil(), this._plazo(), this._objetivo()));
  readonly oferta = computed(() =>
    this.esPJ() ? ofertaPj(this.tipoEmpresa(), this._perfil()) : null,
  );
  /** Persona Jurídica no tiene selector de alcance: siempre «both» */
  readonly alcance = computed<AlcanceVinculacion>(() => (this.esPJ() ? 'both' : this._alcance()));
  /** El cliente aceptó la recomendación: la distribución queda cargada con la mezcla y no se edita */
  readonly bloqueada = computed(() => this._decision() === 'accepted');

  readonly seleccion = computed<SeleccionDistribucion>(() => ({
    fvp: this._fvp(),
    fic: this._fic(),
    otros: this._otros(),
    otrosFic: this._otrosFic(),
    alcance: this.alcance(),
  }));
  readonly seleccionados = computed(() => seleccionados(this.seleccion(), this.esPJ()));
  readonly clasificacion = computed(() => clasificacionDerivada(this.seleccionados()));
  readonly hayComplejos = computed(() => hayComplejos(this.clasificacion()));

  readonly errores = computed(() =>
    validarAsistente({
      operativa: this._operativa(),
      clienteExistente: this.clienteExistente(),
      esPJ: this.esPJ(),
      ruta: this._ruta(),
      identificacion: this._identificacion(),
      encuestaCompleta: this.encuestaCompleta(),
      perfil: this._perfil(),
      categoria: this._categoria(),
      plazo: this._plazo(),
      objetivo: this._objetivo(),
      decision: this._decision(),
      distribucion: {
        ...this.seleccion(),
        nombresEspecificos: this._nombresEspecificos(),
        analisisIntegral: this._analisisIntegral(),
        justificacion: this._justificacion(),
        requisitos: this._requisitos(),
      },
    }),
  );

  /** Fast Track se salta el paso de recomendación */
  readonly pasosVisibles = computed<readonly number[]>(() =>
    this.fastTrack() ? [0, 1, 2, 4] : [0, 1, 2, 3, 4],
  );
  /** Posición (desde 1) del paso actual entre los visibles */
  readonly posicion = computed(() => this.pasosVisibles().indexOf(this._paso()) + 1);
  readonly incompletos = computed<ReadonlySet<number>>(
    () => new Set(this.errores().map((e) => e.paso)),
  );
  readonly erroresDelPaso = computed(() => this.errores().filter((e) => e.paso === this._paso()));
  readonly esPrimerPaso = computed(() => this._paso() === this.pasosVisibles()[0]);
  readonly esUltimoPaso = computed(() => this._paso() === this.pasosVisibles().at(-1));

  /** Hay datos ingresados por el asesor (más allá de lo precargado) que se perderían al cerrar */
  readonly hayProgreso = computed(() => {
    const id = this._identificacion();
    return (
      !!id.advisorName.trim() ||
      !!id.advisorLinkType ||
      !!id.advisorAmvCertification ||
      !!id.city.trim() ||
      Object.keys(this._respuestas()).length > 0 ||
      !!this._categoria() ||
      !!this._ruta() ||
      !!this._plazo() ||
      !!this._objetivo() ||
      !!this._decision() ||
      Object.keys(this._fvp()).length > 0 ||
      Object.keys(this._fic()).length > 0 ||
      Object.keys(this._nombresEspecificos()).length > 0 ||
      this._otros().some((f) => f.fundName.trim() || f.percentage.trim())
    );
  });

  // ── Navegación ──

  /** Clicable si ya se visitó, si los anteriores visibles están completos o si ya se intentó finalizar */
  esClicable(paso: number): boolean {
    if (this._soloVer() || this._revision() || this._intentoEnviar() || this._visitados().has(paso)) return true;
    const visibles = this.pasosVisibles();
    const incompletos = this.incompletos();
    return visibles.slice(0, visibles.indexOf(paso)).every((p) => !incompletos.has(p));
  }

  irA(paso: number): void {
    if (!this.esClicable(paso)) return;
    this._intentoContinuar.set(false);
    this._visitados.update((v) => new Set(v).add(paso));
    this._paso.set(paso);
  }

  /** Pasa al siguiente paso visible (el asistente ya guardó el actual) */
  avanzar(): void {
    const visibles = this.pasosVisibles();
    const siguiente = visibles[visibles.indexOf(this._paso()) + 1];
    if (siguiente === undefined) return;
    this._visitados.update((v) => new Set(v).add(siguiente));
    this._paso.set(siguiente);
  }

  retroceder(): void {
    this._intentoContinuar.set(false);
    const visibles = this.pasosVisibles();
    const posicion = visibles.indexOf(this._paso());
    if (posicion > 0) this._paso.set(visibles[posicion - 1]);
  }

  marcarIntentoContinuar(intento: boolean): void {
    this._intentoContinuar.set(intento);
  }

  marcarIntentoEnviar(): void {
    this._intentoEnviar.set(true);
  }

  /** «Ver» del historial: solo lectura */
  activarSoloVer(): void {
    this._soloVer.set(true);
  }

  /** «Revisar y aprobar»: editable, sin guardar por paso (los cambios se guardan al aprobar) */
  activarRevision(): void {
    this._revision.set(true);
  }

  /** El borrador ya existe en RecomendacionStore: los pasos siguientes guardan sobre él */
  registrarBorrador(id: string): void {
    this._recomendacionId.set(id);
  }

  // ── Precarga ──

  /** Precarga desde una recomendación guardada (precargar desde otra o editar un borrador) */
  precargar(r: RespuestasRp): void {
    const id = r.identification;
    const d = r.distribution;
    this._respuestas.set({ ...(r.survey?.surveyAnswers ?? {}) });
    this._perfil.set((r.survey?.riskProfile as PerfilRiesgo) || null);
    this._categoria.set(r.categorization?.category ?? '');
    this._ruta.set(r.categorization?.route || '');
    this._identificacion.set({
      ...IDENTIFICACION_VACIA,
      advisorQuality: '',
      advisoryCondition: '',
      ...id,
      fillDate: hoyIso(),
    });
    this._soloLectura.update((actual) => new Set(actual).add('fillDate'));
    this._plazo.set((r.selection?.term as PlazoInversion) || '');
    this._objetivo.set((r.selection?.objective as ObjetivoInversion) || '');
    this._decision.set(r.selection?.clientDecision ?? '');
    this._fvp.set(registroFvp(d?.fvpSelection));
    this._fic.set(registroFic(d?.ficSelection));
    // Como producción: sin «Otros» guardados la lista queda vacía (la de Fiduciaria sí arranca con una fila)
    this._otros.set([...(d?.otherProducts ?? [])]);
    this._alcance.set(d?.linkageScope || 'both');
    this._otrosFic.set(d?.otherFicProducts?.length ? [...d.otherFicProducts] : [filaVacia()]);
    this._nombresEspecificos.set({ ...(d?.specificNames ?? {}) });
    this._analisisIntegral.set({ ...(d?.integralAnalysis ?? {}) });
    this._justificacion.set(d?.integralJustification ?? '');
    this._requisitos.set({ ...(d?.requirementChecks ?? {}) });
  }

  /**
   * Lo que Contigo ya conoce con certeza (cliente de la ficha y asesor) queda precargado y de solo lectura, también
   * al precargar o editar: se llama después de `precargar`.
   */
  /** Desde el menú, para una recomendación nueva o de un futuro cliente: no deja usar documentos de clientes existentes */
  bloquearDocumentos(documentos: ReadonlySet<string>): void {
    this._documentosBloqueados.set(documentos);
  }

  precargarDesdeContigo({ cliente, asesor }: ContextoAsistente): void {
    const soloLectura = new Set<keyof IdentificacionRp>(['fillDate']);
    const sig: IdentificacionRp = { ...this._identificacion(), fillDate: hoyIso() };
    const fijar = (campo: keyof IdentificacionRp, valor: string) => {
      if (!valor) return;
      sig[campo] = valor;
      soloLectura.add(campo);
    };
    if (cliente) {
      fijar('clientDocType', cliente.tipoDoc ? opcionTipoDocumento(cliente.tipoDoc) : '');
      fijar('clientDocNumber', cliente.numeroDoc);
      fijar('clientFirstName', cliente.nombres);
      fijar('clientLastName', cliente.apellidos);
      fijar('clientEmail', cliente.correo);
    }
    fijar('advisorName', asesor.nombre.replace(/,/g, ' ').replace(/\s+/g, ' ').trim());
    fijar('advisorDocNumber', asesor.documento);
    fijar('fpEmail', asesor.correo);
    this._identificacion.set(sig);
    this._soloLectura.set(soloLectura);
  }

  /** Rol operativa: el asesor no se precarga, se elige entre los de la agencia */
  activarOperativa(): void {
    this._operativa.set(true);
  }

  // ── Paso 1 ──

  /** La operativa elige el asesor de su agencia: su cédula y correo quedan de solo lectura */
  asignarAsesor(a: { nombre: string; documento: string; correo: string } | null): void {
    this._identificacion.update((x) => ({
      ...x,
      advisorName: a?.nombre ?? '',
      advisorDocNumber: a?.documento ?? '',
      fpEmail: a?.correo ?? '',
    }));
    this._soloLectura.update((s) => {
      const n = new Set(s);
      for (const c of ['advisorDocNumber', 'fpEmail'] as const) {
        if (a) n.add(c);
        else n.delete(c);
      }
      return n;
    });
  }

  cambiarIdentificacion(campo: keyof IdentificacionRp, valor: string): void {
    this._identificacion.update((actual) => ({ ...actual, [campo]: valor }));
  }

  // ── Paso 2 ──

  /** Al quedar todas respondidas se calcula el perfil (en producción, al guardar la encuesta en el servicio) */
  responder(preguntaId: string, codigo: string): void {
    this._respuestas.update((actual) => ({ ...actual, [preguntaId]: codigo }));
    if (this.encuestaCompleta()) this._perfil.set(calcularPerfil(this.esPJ(), this._respuestas()));
  }

  // ── Paso 3 ──

  elegirCategoria(categoria: string): void {
    this._categoria.set(categoria);
  }

  /** Cambiar de ruta invalida la decisión del cliente y depura la selección */
  elegirRuta(ruta: RutaRecomendacion): void {
    this._ruta.set(ruta);
    this._decision.set('');
    this._otros.set([filaVacia(), filaVacia()]);
    this._otrosFic.set([filaVacia()]);
    this._alcance.set('both');
  }

  // ── Paso 4 ──

  elegirPlazo(plazo: PlazoInversion): void {
    this._plazo.set(plazo);
    this.limpiarSeleccion();
  }

  elegirObjetivo(objetivo: ObjetivoInversion): void {
    this._objetivo.set(objetivo);
    this.limpiarSeleccion();
  }

  /** Al aceptar se carga lo recomendado (PN: la mezcla en el FVP; PJ: los FIC de la oferta); al apartarse, nada */
  decidir(decision: DecisionAsistente): void {
    this._decision.set(decision);
    this.vaciarDistribucion();
    if (decision !== 'accepted') return;
    if (this.esPJ()) {
      const recomendados = nombresFicPj(this.oferta());
      this._fic.set(
        Object.fromEntries(
          FONDOS_FIC.filter((f) => recomendados.has(f[1])).map((f) => [llaveFondo(f), true]),
        ),
      );
    } else {
      this._fvp.set(
        Object.fromEntries(
          composicionMezcla(this.mezcla()).map(([nombre, peso]) => {
            const fila = FONDOS_FVP.find((f) => f[1] === nombre);
            return [fila ? llaveFondo(fila) : nombre, String(peso)];
          }),
        ),
      );
    }
  }

  // ── Paso 5 ──

  cambiarPorcentajeFvp(llave: string, valor: string): void {
    this._fvp.update((actual) => ({ ...actual, [llave]: valor }));
    // Sin porcentaje la celda «Nombre específico» se oculta: no debe quedar un valor sin mostrarse
    if (!(parseFloat(valor) > 0)) this._nombresEspecificos.update((n) => sinLlave(n, llave));
  }

  marcarFic(llave: string, marcado: boolean): void {
    this._fic.update((actual) =>
      marcado ? { ...actual, [llave]: true } : sinLlave(actual, llave),
    );
    if (!marcado) this._nombresEspecificos.update((n) => sinLlave(n, llave));
  }

  elegirNombreEspecifico(llave: string, idInstancia: string): void {
    this._nombresEspecificos.update((actual) => ({ ...actual, [llave]: idInstancia }));
  }

  cambiarOtro(indice: number, cambio: Partial<FilaFondoRp>): void {
    this._otros.update((filas) => filas.map((f, i) => (i === indice ? { ...f, ...cambio } : f)));
  }

  cambiarOtroFic(indice: number, cambio: Partial<FilaFondoRp>): void {
    this._otrosFic.update((filas) => filas.map((f, i) => (i === indice ? { ...f, ...cambio } : f)));
  }

  /** Cambia el alcance y depura lo que deja de aplicar («solo Fiduciaria» no aplica si el cliente aceptó) */
  cambiarAlcance(alcance: AlcanceVinculacion): void {
    if (alcance === 'fic' && this.bloqueada()) return;
    this._alcance.set(alcance);
    if (alcance === 'fic') {
      this._fvp.set({});
      this._otros.set([filaVacia(), filaVacia()]);
    } else if (alcance === 'fvp') {
      this._fic.set({});
      this._otrosFic.set([filaVacia()]);
    }
  }

  marcarRequisito(llave: string, marcado: boolean): void {
    this._requisitos.update((actual) =>
      marcado ? { ...actual, [llave]: true } : sinLlave(actual, llave),
    );
  }

  cambiarAnalisis(campo: string, valor: string): void {
    this._analisisIntegral.update((actual) => ({ ...actual, [campo]: valor }));
  }

  cambiarJustificacion(valor: string): void {
    this._justificacion.set(valor);
  }

  private limpiarSeleccion(): void {
    this._decision.set('');
    this.vaciarDistribucion();
  }

  private vaciarDistribucion(): void {
    this._fvp.set({});
    this._fic.set({});
    this._otros.set([filaVacia(), filaVacia()]);
    this._otrosFic.set([filaVacia()]);
  }
}
