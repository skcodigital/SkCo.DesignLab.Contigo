import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AvisoStore } from '@core/state/aviso.store';
import { DECISIONES, PROXIMOS_PASOS } from '../../constants/textos';
import type { RecomendacionResumen } from '../../interfaces/estrategia';
import type { ValorDecision } from '../../interfaces/valores';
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
@Component({
  selector: 'nc-parte-decision',
  imports: [Seccion, Aviso, Cargando, Fuente, SinDato],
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
    label: d.label,
    conRp: requiereRecomendacion(d),
  }));
  protected readonly pasos = PROXIMOS_PASOS;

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
