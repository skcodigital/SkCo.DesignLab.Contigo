import { LocationStrategy } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, output, signal, untracked } from '@angular/core';
import { RUTAS } from '@core/constants/rutas';
import { Icono } from '@features/asesoria-pro/components/icono/icono';
import { AvisoStore } from '@core/state/aviso.store';
import { WrappedPortafolio } from '../../marco/wrapped-portafolio/wrapped-portafolio';
import { diapositivasEstrategia, LEYENDA_RESUMEN_ESTRATEGIA } from '../../marco/wrapped-portafolio/diapositivas-estrategia';
import { lineasResultado, vistaResultado } from '../../logica/estrategia/resultado-propuesta';
import { nombresAlternativas, pesosDeMezcla, VENTANA_POR_DEFECTO, voluntarioDe } from '../../logica/estrategia/parte-alternativas';
import { resultadoAutogestion, sinCambiosAutogestion } from '../../logica/estrategia/autogestion';
import { textoVentana } from '../../logica/estrategia/comparacion';
import { PresentacionEstrategia } from '../../state/presentacion-estrategia';
import { DECISIONES, PARTES_ESTRATEGIA, PROXIMOS_PASOS, TEXTOS_ESTRATEGIA, type ParteId } from '../../constants/textos';
import type { RecomendacionResumen } from '../../interfaces/estrategia';
import type { ValorDecision } from '../../interfaces/valores';
import { TratoCorreo } from '../../../components/trato-correo/trato-correo';
import { SesionGrabadaStore } from '../../../state/sesion-grabada.store';
import { TratoCorreoStore } from '../../../state/trato-correo.store';
import { TEXTOS_CORREO, textoCorreo } from '../../../utils/correo-cliente';
import { ASESOR_DEL_LAB } from '../../data/contratos-estrategia.mock';
import { bloquesCorreoCierre, decisionDelPaso, detalleOpcion, estrategiaDestacada } from '../../logica/estrategia/correo-cierre';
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
  fueraDePerfil,
  TEXTO_FUERA_DE_PERFIL,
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
import { RESUMEN_ENVIADO } from './resumen-cierre';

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
  imports: [Seccion, Aviso, Cargando, Fuente, SinDato, Icono, TratoCorreo, WrappedPortafolio],
  templateUrl: './parte-decision.html',
  styleUrl: './parte-decision.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParteDecision {
  private readonly store = inject(EstrategiaStore);
  private readonly datos = inject(DatosEstrategia);
  private readonly casos = inject(CasosEstrategia);
  private readonly avisos = inject(AvisoStore);
  private readonly sesion = inject(SesionGrabadaStore);
  /** De usted o de tú en el correo al cliente (lo elige el asesor bajo «Enviar resumen…») */
  protected readonly trato = inject(TratoCorreoStore).trato;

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
  /** El desplegable «Ver resumen para el cliente» suelto, debajo de los pasos: oculto, ahora va en la tarjeta del envío */
  protected readonly conResumenSuelto = false;
  /** El encabezado del correo en la vista previa (datos ficticios: el correo real sale del Outlook del asesor) */
  protected readonly correo = {
    de: `${ASESOR_DEL_LAB} · Financial Planner`,
    para: `${this.datos.cliente.nombre} · o•••••z@correo.com`,
    asunto: TEXTOS_CORREO.asunto(TEXTOS_ESTRATEGIA.titulo),
  };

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
  /** Lo que el cliente tiene hoy en su pensión voluntaria, para saber si lo armado en el paso 3 cambia algo */
  private readonly hoyVol = computed(() => {
    const contratos = this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? []).contratos ?? [];
    return voluntarioDe(this.datos.alternativas(contratos).diagnostico.pos.posiciones).hoy;
  });
  /** La decisión que le corresponde a lo armado; en Autogestión sin cambios frente a hoy, «Sin cambios» */
  protected readonly delPaso = computed(() => {
    const a = this.alt();
    if (a.camino === 'autogestion' && sinCambiosAutogestion(a.gestion, a.parcial ?? null, a.propuesta ?? {}, this.hoyVol()))
      return 'mantener-estrategia';
    // Sin nada armado en el paso anterior, el cliente se queda con lo que tiene: «Mantener su estrategia actual»
    return decisionDelPaso(a) ?? 'mantener-estrategia';
  });
  /** Se eligió un camino en «Armar estrategia» (sin él no se muestra «La que armaron») */
  protected readonly hayArmada = computed(() => !!this.alt().camino);
  protected readonly tarjetas = computed(() =>
    this.opciones.map((o) => ({ ...o, detalle: detalleOpcion(o.code, this.alt()), delPaso: o.code === this.delPaso() })),
  );
  /** Tras elegir: la estrategia que queda (mezcla o portafolios con su peso), si coincide con lo que se armó */
  protected readonly destacada = computed(() => estrategiaDestacada(this.valor().decision, this.alt()));
  /** La presentación del versus armada en el paso 3 (actual vs nueva), para descargarla en PDF */
  private readonly delPaso3 = inject(PresentacionEstrategia).diapositivas;
  /**
   * Se arma aquí con lo decidido (como en el paso 3), así se descarga siempre, aunque no se haya abierto «Arma la
   * estrategia» en esta sesión; si no se puede, la que dejó el paso 3
   */
  /** Lo armado en el paso 3: la distribución nueva frente a la de hoy, con los datos de los contratos */
  private readonly armada = computed(() => {
    const a = this.alt();
    if (!this.destacada() || !a.camino) return null;
    const contratos = this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? []).contratos ?? [];
    const d = this.datos.alternativas(contratos);
    const vol = voluntarioDe(d.diagnostico.pos.posiciones);
    const nombres = nombresAlternativas(d, vol.vol, a.nombres);
    const ventana = a.ventana ?? VENTANA_POR_DEFECTO;
    let propuesta: Record<string, number>;
    let titulo: string;
    let tituloHoy = 'Hoy';
    let conCambios = true;
    if (a.camino === 'invested') {
      const m = d.mezclas.find((x) => x.id === a.mezcla);
      if (!m) return null;
      propuesta = pesosDeMezcla(m).pesos;
      titulo = m.nombre;
    } else {
      const r = a.gestion ? resultadoAutogestion(a.gestion, vol.hoy, a.propuesta, a.parcial ?? null) : null;
      if (!r) return null;
      ({ propuesta, titulo, tituloHoy, conCambios } = r);
    }
    return { a, d, vol, nombres, ventana, propuesta, titulo, tituloHoy, conCambios };
  });

  /** La simulación de lo armado, la misma del paso 3 en la ventana guardada: la presentación y la lectura del perfil */
  private readonly simulada = computed(() => {
    const x = this.armada();
    if (!x?.a.camino) return null;
    const lineas = lineasResultado(x.vol.hoy, x.propuesta, x.tituloHoy, x.titulo);
    const h = this.datos.historicos(lineas, x.ventana);
    const v = vistaResultado({ d: x.d, h, saldos: x.vol.saldos, propuesta: x.propuesta, conCambios: x.conCambios });
    return { x, h, v };
  });
  /**
   * Fuera de su perfil (lo que dice la alerta de «Arma la estrategia»): solo en Autogestión y con la decisión que se
   * armó. Avisa junto a «Registrar la decisión», nunca bloquea, y va al correo del cliente
   */
  protected readonly fueraDePerfil = computed(() => {
    const s = this.simulada();
    return !!s && fueraDePerfil(s.x.a.camino, s.v.lectura.estado);
  });
  protected readonly textoFueraDePerfil = TEXTO_FUERA_DE_PERFIL;

  private readonly propia = computed(() => {
    const s = this.simulada();
    if (!s) return null;
    const { x, h, v } = s;
    const { a, vol, nombres, ventana, propuesta, titulo, tituloHoy } = x;
    if (!a.camino) return null;
    const ok = v.armada && h?.alineados;
    return diapositivasEstrategia({
      tituloHoy,
      titulo,
      compHoy: v.compHoy,
      compPropuesta: v.compPropuesta,
      mov: v.mov,
      nombres,
      pesosHoy: vol.hoy,
      pesosNueva: propuesta,
      serieHoy: ok ? (h.alineados?.porLinea['hoy'] ?? []) : [],
      seriePropuesta: ok ? (h.alineados?.porLinea['propuesta'] ?? []) : [],
      metricasHoy: ok ? (h.metricas['hoy'] ?? null) : null,
      metricasPropuesta: ok ? (h.metricas['propuesta'] ?? null) : null,
      lectura: v.lectura,
      alertar: a.camino === 'autogestion',
      periodo: textoVentana(ventana),
      camino: a.camino,
    });
  });
  /** El cake pequeño de «Nueva estrategia»: un arco por portafolio, con los colores de las gráficas de la librería */
  protected readonly dona = computed(() => {
    const x = this.armada();
    if (!x) return null;
    const filas = Object.entries(x.propuesta)
      .filter(([, p]) => p > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([id, p]) => ({ n: x.nombres(id).split(' / ')[0] ?? id, p }));
    const total = filas.reduce((t, f) => t + f.p, 0);
    if (!total) return null;
    const circ = 2 * Math.PI * 15.9155;
    const gap = filas.length > 1 ? 0.6 : 0;
    let acum = 0;
    return filas.map((f, i) => {
      const largo = (f.p / total) * circ;
      const arco = {
        n: f.n,
        p: Math.round((f.p / total) * 100),
        color: `var(--sk-charts-c0${(i % 8) + 1})`,
        dash: `${Math.max(0, largo - gap)} ${circ}`,
        offset: -acum,
      };
      acum += largo;
      return arco;
    });
  });
  protected readonly presentacion = computed(() => {
    const p = this.propia();
    return p?.length ? p : this.delPaso3();
  });
  /** El enlace para descargar en PDF la presentación del actual vs nuevo (oculto por ahora) */
  protected readonly conPdfPresentacion = false;
  protected readonly leyendaPdf = LEYENDA_RESUMEN_ESTRATEGIA;
  protected readonly archivoPdf = `Estrategia actual vs nueva - ${this.datos.cliente.nombre}`;

  /** El bloque corto de «decisión registrada» que reemplazaba el formulario: oculto (17-dic-2026) */
  protected readonly conBloqueRegistrado: boolean = false;
  /** Con el cierre registrado, «Salir» cierra el journey (lo atiende el marco) */
  readonly salir = output<void>();
  protected readonly ayudaBloqueo = 'Para elegir otra decisión, cambia la estrategia en «Armar estrategia».';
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

  /**
   * «Ver resumen para el cliente»: el correo al cliente (como el que sale del Outlook del asesor en el laboratorio de
   * Lovable), con lo elegido hasta ahora y de usted o de tú
   */
  protected readonly resumen = computed(() => {
    const v = this.valor();
    return textoCorreo({
      nombreCliente: this.datos.cliente.nombre,
      journey: TEXTOS_ESTRATEGIA.titulo,
      tratamiento: this.trato(),
      bloques: bloquesCorreoCierre(
        {
          decision: v.decision,
          alternativas: this.alt(),
          pasos: v.pasos,
          seguimiento: v.fechaSeguimiento ? { fecha: v.fechaSeguimiento, hora: this.hora() } : null,
          rp: v.rp,
          ultima: this.ultimaRp(),
          fueraDePerfil: this.fueraDePerfil(),
        },
        this.trato(),
      ),
      // Lo que resumió la IA de la sesión grabada, si el asesor lo pidió («Grabar sesión»)
      resumenSesion: this.sesion.resumenPara(this.store.claveSesion()),
    });
  });

  /** La última Recomendación Profesional finalizada del cliente, para el correo */
  private readonly ultimaRp = computed(() => {
    const u = this.datos.perfil().ultima;
    return u.estado === 'ok'
      ? { fecha: u.datos.fecha, perfil: u.datos.perfil, mezcla: u.datos.mezclaAsignada }
      : null;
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

  /** La lista para vincular la Recomendación Profesional de Contigo, oculta (16-dic-2026): true la devuelve */
  protected readonly conVinculoRp = false;
  /** Por dónde se hará el proceso de Recomendación Profesional */
  protected readonly procesosRp = [
    { id: 'portal', texto: 'Se hará el proceso por su Portal Clientes' },
    { id: 'contigo', texto: 'Se hará el proceso a través de la Recomendación Profesional de Contigo' },
  ] as const;
  /** La pestaña «Recomendación Prof.» de la ficha del cliente, en otra pestaña para no cerrar la conversación */
  protected readonly hrefFichaRp = inject(LocationStrategy).prepareExternalUrl(`/${RUTAS.ficha}?tab=recomendacion`);
  protected elegirProcesoRp(id: 'portal' | 'contigo'): void {
    this.store.cambiarDecision({ ...this.valor(), procesoRp: id });
  }

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timerCopia));
    // La decisión es la que se armó en el paso anterior: llega marcada y se actualiza si cambian la estrategia (antes
    // solo se marcaba con el Cierre vacío y quedaba una decisión vieja)
    effect(() => {
      const d = this.delPaso();
      untracked(() => {
        if (d && this.valor().decision !== d && !this.soloLectura() && !this.registrada()) this.elegir(d);
      });
    });
  }

  /** Con algo armado en el paso anterior, las demás decisiones quedan bloqueadas: se cambian en ese paso */
  protected bloqueada(code: string): boolean {
    const d = this.delPaso();
    return this.soloLectura() || (!!d && code !== d);
  }

  protected elegir(code: string): void {
    if (this.bloqueada(code)) return;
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
