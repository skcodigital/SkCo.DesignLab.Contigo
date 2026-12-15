import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { Icono } from '@features/asesoria-pro/components/icono/icono';
import { AvisoStore } from '@core/state/aviso.store';
import { DECISIONES, PARTES_ESTRATEGIA, PROXIMOS_PASOS, type ParteId } from '../../constants/textos';
import type { RecomendacionResumen } from '../../interfaces/estrategia';
import type { ValorAlternativas, ValorDecision } from '../../interfaces/valores';
import {
  ABRE_RECOMENDACION,
  alternarPaso,
  CONSULTANDO_RECOMENDACIONES_DECISION,
  alternarRp,
  AYUDA_DECISION_REGISTRADA,
  AYUDA_QUE_DECIDIO,
  AYUDA_RECOMENDACION,
  CON_RECOMENDACION,
  ENVIAR_RESUMEN,
  ETIQUETA_NOTAS_DECISION,
  entradaCierre,
  etiquetaDecision,
  etiquetaFechaSeguimiento,
  FALTA_FECHA,
  filasRecomendaciones,
  FUENTE_RECOMENDACIONES,
  fuentesPorPoner,
  listoParaRegistrar,
  MAX_NOTAS_DECISION,
  pideFecha,
  REGISTRAR_DECISION,
  requiereRecomendacion,
  SIN_RECOMENDACIONES,
  TEXTO_PENDIENTE_RP,
  textoBotonRp,
  textoErrorRecomendaciones,
  textoRpRegistrada,
  textoSeguimiento,
  textoVerResumen,
  TITULO_DECISION_REGISTRADA,
  TITULO_PROXIMOS_PASOS,
  TITULO_QUE_DECIDIO,
  TITULO_RECOMENDACION,
} from '../../logica/estrategia/parte-decision';
import { urlGoogle, urlTeams } from '../../../utils/agenda';
import { Aviso } from '../../piezas/aviso/aviso';
import { Cargando } from '../../piezas/cargando/cargando';
import { Fuente } from '../../piezas/fuente/fuente';
import { Seccion } from '../../piezas/seccion/seccion';
import { SinDato } from '../../piezas/sin-dato/sin-dato';
import { CasosEstrategia } from '../../state/casos-estrategia';
import { DatosEstrategia } from '../../state/datos-estrategia';
import { EstrategiaStore } from '../../state/estrategia.store';
import { RESUMEN_ENVIADO, seccionesCierre, textoCierre } from './resumen-cierre';

/**
 * Parte «Decisión» (ParteDecision de WN): lo que decidió el cliente (también mantener su estrategia o no hacer cambios),
 * la Recomendación Profesional cuando la decisión cambia la asignación, los próximos pasos y el seguimiento. El journey
 * no crea ni llena una Recomendación Profesional: vincula la que el asesor ya finalizó en Contigo; sin una vinculada, la
 * gestión queda «pendiente de Recomendación Profesional». Pone su propio botón («Registrar la decisión», sin «Atrás», como WN);
 * registrada, muestra «Decisión registrada» y la conversación queda en solo lectura. Ninguna decisión ejecuta
 * movimientos.
 */
/** Hora por defecto de la reunión de seguimiento (como en el retiro) */
const HORA_SEGUIMIENTO = '10:00';

@Component({
  selector: 'nc-parte-decision',
  imports: [Seccion, Aviso, Cargando, Fuente, SinDato, Icono],
  templateUrl: './parte-decision.html',
  styleUrl: './parte-decision.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParteDecision {
  private readonly store = inject(EstrategiaStore);
  private readonly datos = inject(DatosEstrategia);
  private readonly casos = inject(CasosEstrategia);
  private readonly avisos = inject(AvisoStore);

  protected readonly t = {
    queDecidio: TITULO_QUE_DECIDIO,
    ayudaQueDecidio: AYUDA_QUE_DECIDIO,
    conRecomendacion: CON_RECOMENDACION,
    recomendacion: TITULO_RECOMENDACION,
    ayudaRecomendacion: AYUDA_RECOMENDACION,
    pendienteRp: TEXTO_PENDIENTE_RP,
    abreRecomendacion: ABRE_RECOMENDACION,
    sinRecomendaciones: SIN_RECOMENDACIONES,
    consultandoRecomendaciones: CONSULTANDO_RECOMENDACIONES_DECISION,
    fuenteRecomendaciones: FUENTE_RECOMENDACIONES,
    proximos: TITULO_PROXIMOS_PASOS,
    notas: ETIQUETA_NOTAS_DECISION,
    faltaFecha: FALTA_FECHA,
    registrar: REGISTRAR_DECISION,
    registrada: TITULO_DECISION_REGISTRADA,
    ayudaRegistrada: AYUDA_DECISION_REGISTRADA,
    enviar: ENVIAR_RESUMEN,
  } as const;
  protected readonly textoBotonRp = textoBotonRp;
  protected readonly textoVerResumen = textoVerResumen;
  protected readonly textoSeguimiento = textoSeguimiento;

  /** Todas las decisiones (en el DesignLab no hay opciones ocultas) */
  protected readonly opciones = DECISIONES.map((d) => ({
    code: d.code,
    label: d.corto ?? d.label,
    grupo: d.grupo ?? '',
    conRp: requiereRecomendacion(d),
  }));
  /** Las opciones por grupo (Invested, Autogestión con su tipo de gestión, Sin cambios), en el orden de la lista */
  protected readonly grupos = [...new Set(this.opciones.map((o) => o.grupo))].map((g) => ({
    nombre: g,
    opciones: this.opciones.filter((o) => o.grupo === g),
  }));
  protected readonly pasos = PROXIMOS_PASOS;
  /** La parte anterior a la Decisión, para «Atrás» */
  protected readonly anterior: ParteId | null =
    PARTES_ESTRATEGIA[PARTES_ESTRATEGIA.findIndex((p) => p.id === 'decision') - 1]?.id ?? null;
  protected readonly copiar = signal('Copiar');
  private timerCopia?: ReturnType<typeof setTimeout>;
  /** Oculto: los próximos pasos de antes (tres casillas); true para recuperarlos */
  protected readonly conPasosAntes = false;

  // --- Reunión de seguimiento (como en «Acompañamiento al retirar») ---
  protected readonly hoy = new Date().toISOString().slice(0, 10);
  protected readonly horaDefecto = HORA_SEGUIMIENTO;
  protected readonly maxNotas = MAX_NOTAS_DECISION;
  protected readonly hora = signal(HORA_SEGUIMIENTO);
  protected readonly agendaLista = computed(() => !!this.valor().fechaSeguimiento);
  /** Sin cifras del cliente: viaja a herramientas externas */
  private readonly tituloAgenda = 'Seguimiento revisión de estrategia · ' + this.datos.cliente.nombre;
  private readonly detalleAgenda = 'Reunión de seguimiento de la revisión de estrategia de inversión.';
  protected readonly urlGoogle = computed(() =>
    urlGoogle(this.tituloAgenda, this.detalleAgenda, this.valor().fechaSeguimiento, this.hora()),
  );
  protected readonly urlTeams = computed(() =>
    urlTeams(this.tituloAgenda, this.detalleAgenda, this.valor().fechaSeguimiento, this.hora()),
  );
  /** Oculto por ahora: la línea de detalle y «Con Recomendación Profesional» en las tarjetas (true para recuperarlos) */
  protected readonly conDetalle = false;

  /** Lo que se armó en «Armar la estrategia»: la decisión que le corresponde y su detalle (como el Cierre de retiro) */
  private readonly alt = this.store.alternativas;
  protected readonly delPaso = computed(() => decisionDelPaso(this.alt()));
  protected readonly tarjetas = computed(() =>
    this.opciones.map((o) => ({ ...o, detalle: detalleOpcion(o.code, this.alt()), delPaso: o.code === this.delPaso() })),
  );
  /** Tras elegir: la estrategia que queda (mezcla o portafolios con su peso), si coincide con lo que se armó */
  protected readonly destacada = computed(() => {
    const d = this.valor().decision;
    if (!d || d !== this.delPaso()) return null;
    const a = this.alt();
    const nom = (id: string) => a.nombres?.[id] ?? id;
    if (a.camino === 'invested' && a.mezcla) return { titulo: 'Mezcla elegida', valor: nom(a.mezcla), filas: [] as { n: string; p: number }[] };
    if (a.camino === 'autogestion') {
      const filas = Object.entries(a.propuesta)
        .filter(([, p]) => p > 0)
        .sort((x, y) => y[1] - x[1])
        .map(([id, p]) => ({ n: nom(id), p: Math.round(p) }));
      if (!filas.length) return null;
      return { titulo: 'Nueva estrategia', valor: filas.length === 1 ? '1 portafolio' : filas.length + ' portafolios', filas };
    }
    return null;
  });

  protected readonly soloLectura = this.store.soloLectura;
  protected readonly valor = this.store.decision;
  protected readonly registrada = this.store.registrada;
  protected readonly verResumen = signal(false);

  protected readonly conRp = computed(() =>
    requiereRecomendacion(DECISIONES.find((d) => d.code === this.valor().decision)),
  );
  protected readonly pideFecha = computed(() => pideFecha(this.valor()));
  protected readonly listo = computed(() => listoParaRegistrar(this.valor()));
  protected readonly etiquetaFecha = computed(() => etiquetaFechaSeguimiento(this.pideFecha()));

  /** Con las demoras del prototipo, mientras llegan las Recomendaciones Profesionales */
  protected readonly consultandoRp = computed(() => this.casos.consultando('perfil'));

  /** Las Recomendaciones Profesionales del cliente para vincular, o por qué no se ven */
  protected readonly recomendaciones = computed(() => {
    const s = this.datos.perfil().recomendaciones;
    if (s.estado === 'ok')
      return {
        filas: filasRecomendaciones(s.datos, this.store.desde(), this.valor().rp),
        error: null,
      };
    return { filas: null, error: s.estado === 'error' ? textoErrorRecomendaciones(s) : null };
  });

  /** Con qué datos se hizo el análisis (saldos y cortes de las fichas de los contratos de la conversación) */
  private readonly fuentes = computed(() => {
    const contratos = this.datos.seleccion(
      this.store.cliente().contratos,
      this.store.mision()?.contratos ?? [],
    ).contratos;
    const dg = this.datos.diagnostico(contratos);
    return { saldosAl: dg.pos.hasta, cortes: dg.cortes };
  });

  /** El resumen que queda registrado, con lo elegido hasta ahora */
  protected readonly resumen = computed(() => {
    const st = this.store.st();
    const decision = this.conFuentes() ?? st.decision;
    return textoCierre(
      this.datos.cliente.nombre,
      seccionesCierre({ ...st, decision }, entradaCierre(decision)),
    );
  });

  // --- Decisión registrada ---
  protected readonly etiquetaRegistrada = computed(() => {
    const r = this.registrada();
    return r ? etiquetaDecision(DECISIONES, r.codigoDecision) : '';
  });
  protected readonly conAccionRp = computed(
    () => this.registrada()?.accion?.actionType === 'recomendacion-profesional',
  );
  protected readonly textoRp = computed(() => textoRpRegistrada(this.valor().rp));

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timerCopia));
    // Llega con la opción que se armó en el paso anterior ya marcada (el asesor la puede cambiar)
    effect(() => {
      const d = this.delPaso();
      untracked(() => {
        if (d && !this.valor().decision && !this.soloLectura() && !this.registrada()) this.elegir(d);
      });
    });
  }

  protected elegir(code: string): void {
    this.store.cambiarDecision({ ...this.valor(), decision: code });
  }

  protected vincular(r: RecomendacionResumen): void {
    this.store.cambiarDecision({ ...this.valor(), rp: alternarRp(this.valor().rp, r) });
  }

  protected alternarPaso(code: string): void {
    const v = this.valor();
    this.store.cambiarDecision({ ...v, pasos: alternarPaso(v.pasos, code) });
  }

  protected cambiarFecha(fecha: string): void {
    this.store.cambiarDecision({ ...this.valor(), fechaSeguimiento: fecha });
  }

  /** Con fecha queda «Programar un seguimiento» entre los pasos; sin fecha, sale */
  protected fijarFecha(fecha: string): void {
    const v = this.valor();
    const sin = v.pasos.filter((p) => p !== 'programar-seguimiento');
    this.store.cambiarDecision({ ...v, fechaSeguimiento: fecha, pasos: fecha ? [...sin, 'programar-seguimiento'] : sin });
  }

  protected cambiarNotas(notas: string): void {
    this.store.cambiarDecision({ ...this.valor(), notas: notas.slice(0, MAX_NOTAS_DECISION) });
  }

  /** Deja las fuentes del análisis en la decisión (van al resumen de cierre) y registra la decisión */
  protected registrar(): void {
    if (this.soloLectura() || !this.listo()) return;
    const v = this.conFuentes() ?? this.valor();
    if (v !== this.valor()) this.store.cambiarDecision(v);
    this.store.registrarDecision(entradaCierre(v));
  }

  protected atras(p: ParteId): void {
    this.store.ir(p);
  }

  protected async copiarResumen(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.resumen());
      this.copiar.set('Copiado');
    } catch {
      this.copiar.set('No se pudo copiar');
    }
    clearTimeout(this.timerCopia);
    this.timerCopia = setTimeout(() => this.copiar.set('Copiar'), 1500);
  }

  protected enviarResumen(): void {
    this.avisos.mostrar(RESUMEN_ENVIADO);
  }

  /** La decisión con las fuentes nuevas; null si ya las tiene (fuentesPorPoner) */
  private conFuentes(): ValorDecision | null {
    const v = this.valor();
    const { saldosAl, cortes } = this.fuentes();
    const f = fuentesPorPoner(
      { readOnly: this.soloLectura(), registrada: this.registrada() !== null, cargando: false },
      v.fuentes,
      saldosAl,
      cortes,
    );
    return f ? { ...v, fuentes: f } : null;
  }
}

/** La decisión que corresponde a lo que se armó en «Armar la estrategia» */
export function decisionDelPaso(a: ValorAlternativas): string | null {
  if (a.camino === 'invested') return 'invested';
  if (a.camino === 'autogestion' && a.gestion) return 'autogestion-' + a.gestion;
  return null;
}

/** La línea de detalle de cada opción; con lo armado en el paso anterior cuando aplica */
export function detalleOpcion(code: string, a: ValorAlternativas): string {
  const n = Object.values(a.propuesta ?? {}).filter((p) => p > 0).length;
  const armada = code === decisionDelPaso(a);
  switch (code) {
    case 'invested':
      return armada && a.mezcla ? 'Mezcla ' + (a.nombres?.[a.mezcla] ?? a.mezcla) : 'Skandia gestiona la estrategia';
    case 'autogestion-total':
      return armada && n ? 'Cambia toda la estrategia a ' + n + (n === 1 ? ' portafolio' : ' portafolios') : 'Cambia toda la estrategia';
    case 'autogestion-parcial':
      return armada && a.parcial ? 'Rebalancea ' + (a.nombres?.[a.parcial] ?? a.parcial) : 'Rebalancea un portafolio';
    case 'autogestion-aportes':
      return armada && n ? 'Sus próximos aportes van a ' + n + (n === 1 ? ' portafolio' : ' portafolios') : 'Solo cambian los aportes futuros';
    case 'mantener-estrategia':
      return 'Sigue con su estrategia de hoy';
    default:
      return '';
  }
}
