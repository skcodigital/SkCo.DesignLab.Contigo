import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, output } from '@angular/core';
import { Cargando } from '../../../piezas/cargando/cargando';
import { PresentacionEstrategia } from '../../../state/presentacion-estrategia';
import { Fuente } from '../../../piezas/fuente/fuente';
import { DatosAlternativas } from '../../../logica/estrategia/alternativas';
import { VentanaHistorico } from '../../../logica/estrategia/historico';
import { idsHistoricos } from '../../../logica/estrategia/historicos';
import { Pesos } from '../../../logica/estrategia/propuesta';
import { esCerrado } from '../../../logica/estrategia/calibrador';
import { marcasVentaPorPortafolio } from '../../../logica/estrategia/posiciones';
import {
  BLOQUE_COMPOSICION,
  BLOQUE_MOVIMIENTOS,
  BLOQUE_RIESGO,
  CALCULANDO_RIESGO,
  FUENTE_RESULTADO,
  lineasResultado,
  PREFIJO_FUENTE_RESULTADO,
  repartoDePesos,
  TITULO_VOLATILIDAD_PERFIL,
  vistaResultado,
  type LineaResultado,
} from '../../../logica/estrategia/resultado-propuesta';
import { CasosEstrategia } from '../../../state/casos-estrategia';
import { DatosEstrategia } from '../../../state/datos-estrategia';
import { EstrategiaStore } from '../../../state/estrategia.store';
import { textoVentana } from '../../../logica/estrategia/comparacion';
import { fmtFecha } from '../../../logica/portafolios/formato';
import { AlertaPerfil, AvisoSimulacion } from '../comparacion/avisos';
import { Bloque } from '../comparacion/bloque';
import type { PieColumna } from '../comparacion/columna-composicion';
import { ComposicionComparada } from '../comparacion/composicion-comparada';
import { MetricasComparadas } from '../comparacion/metricas-comparadas';
import { QueSaleQueEntra } from '../comparacion/que-sale-que-entra';
import { SelectorVentana } from '../comparacion/selector-ventana';
import { VolatilidadPerfil } from '../comparacion/volatilidad-perfil';
import { GraficaHistorica } from '../grafica-historica/grafica-historica';
import { Icono } from '../../../../components/icono/icono';
import { WrappedPortafolio } from '../../../marco/wrapped-portafolio/wrapped-portafolio';
import {
  AYUDA_RESUMEN_ESTRATEGIA,
  diapositivasEstrategia,
  LEYENDA_RESUMEN_ESTRATEGIA,
  SIN_DATOS_ESTRATEGIA,
  TITULO_RESUMEN_ESTRATEGIA,
} from '../../../marco/wrapped-portafolio/diapositivas-estrategia';

/** Las líneas se rehacen cuando cambian las entradas: se comparan por contenido para no rehacer la simulación */
const mismasLineas = (a: readonly LineaResultado[], b: readonly LineaResultado[]) =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * Lo que comparten los dos caminos de Alternativas (ResultadoPropuesta de Wealth Navigator): lo que el cliente tiene
 * hoy frente a una distribución. Arriba, el aviso de simulación y, si no corresponde a su perfil, la alerta; luego la
 * composición por clase de activo con la torta del Monitor, qué saldría y qué entraría de cada portafolio, y el riesgo y
 * el comportamiento con datos pasados. No es una proyección ni una recomendación.
 */
@Component({
  selector: 'nc-resultado-propuesta',
  imports: [
    AlertaPerfil,
    AvisoSimulacion,
    Bloque,
    Cargando,
    ComposicionComparada,
    Fuente,
    GraficaHistorica,
    Icono,
    MetricasComparadas,
    QueSaleQueEntra,
    SelectorVentana,
    VolatilidadPerfil,
    WrappedPortafolio,
  ],
  templateUrl: './resultado-propuesta.html',
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-width: 0;
    }
    .rp-riesgo {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .rp-vt {
      margin: 0 0 8px;
      font-size: 12px;
      font-weight: 600;
      line-height: 16px;
      color: var(--muted-foreground);
    }
.rp-wrapped{display:flex;align-items:center;gap:12px;width:100%;padding:14px 16px;border:1px solid var(--sk-color-primary);border-radius:16px;background:linear-gradient(120deg,rgba(0,199,61,.14),rgba(161,221,112,.10));font-family:var(--sk-font-body);text-align:left;color:inherit;cursor:pointer}
    .rp-wrapped:hover{background:linear-gradient(120deg,rgba(0,199,61,.22),rgba(161,221,112,.16))}
    .rp-wrapped:disabled{border-color:var(--border);background:none;cursor:not-allowed;opacity:.55}
    .rp-wrapped:disabled .rp-wrapped-ico{background:var(--muted-foreground)}
    .rp-wrapped:disabled svg{color:var(--muted-foreground)}
    .rp-sin-cambios{margin:-8px 0 0;font-size:12px;line-height:16px;color:var(--muted-foreground)}
    .rp-wrapped:focus-visible{outline:2px solid var(--sk-color-info);outline-offset:2px}
    .rp-wrapped-ico{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:50%;background:var(--sk-color-primary);font-size:18px;color:#fff}
    .rp-wrapped-txt{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
    .rp-wrapped-txt b{font-family:var(--sk-font-heading);font-size:14px;line-height:22px}
    .rp-wrapped-txt small{font-size:12px;line-height:16px;opacity:.8}
    .rp-wrapped svg{flex:none;width:18px;height:18px;color:var(--sk-color-primary)}
    nc-es-fuente {
      margin-top: -8px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResultadoPropuesta {
  readonly d = input.required<DatosAlternativas>();
  /** Distribución de hoy (pesos por portafolio, id en mayúsculas) */
  readonly hoy = input.required<Pesos>();
  /** Saldo de hoy por portafolio (id en mayúsculas) */
  readonly saldos = input.required<Readonly<Record<string, number>>>();
  /** Fecha de esos saldos */
  readonly saldoAl = input.required<string | null>();
  readonly propuesta = input.required<Pesos>();
  readonly titulo = input.required<string>();
  readonly tituloHoy = input('Hoy');
  readonly ventana = input.required<VentanaHistorico>();
  readonly nombres = input.required<(id: string) => string>();
  /** Comparar con lo invertido hoy (qué saldría y qué entraría) */
  readonly conCambios = input(true);
  /** La estrategia nueva es igual a la de hoy: no hay resultados que presentar y la presentación queda bloqueada */
  readonly sinCambios = input(false);
  protected readonly avisoSinCambios = 'Haz un cambio en la estrategia actual para ver sus resultados.';
  readonly alertaPerfil = input(true);
  /** El periodo del monitor (Desde / Hasta); sin él, la ventana */
  readonly rango = input<{ desde: string; hasta: string } | null>(null);
  /** El camino, para el cierre del resumen (sólo ejecución o Recomendación Profesional) */
  readonly camino = input<'autogestion' | 'invested'>('autogestion');
  /** onVentana de WN */
  readonly cambiarVentana = output<VentanaHistorico>();

  private readonly datos = inject(DatosEstrategia);
  private readonly casos = inject(CasosEstrategia);
  private readonly store = inject(EstrategiaStore);

  /** Identifica la estrategia que se muestra: verla en la presentación activa «Continuar» */
  private readonly huella = computed(() =>
    JSON.stringify([this.store.viendo(), this.titulo(), Object.entries(this.propuesta()).sort()]),
  );

  constructor() {
    effect(() => this.store.marcarHuellaResultados(this.huella()));
    // La presentación del versus queda para «Descargar en PDF» en el Cierre
    const presentacion = inject(PresentacionEstrategia);
    effect(() => presentacion.diapositivas.set(this.diapositivas()));
    inject(DestroyRef).onDestroy(() => this.store.marcarHuellaResultados(null));
  }

  /** Abre la presentación y deja «Continuar» activo */
  protected verResultados(resumen: { abrir(o: HTMLElement | null): void }, origen: HTMLElement): void {
    this.store.marcarResultadosVistos(this.huella());
    resumen.abrir(origen);
  }

  protected readonly calculandoRiesgo = CALCULANDO_RIESGO;
  protected readonly bloqueComposicion = BLOQUE_COMPOSICION;
  protected readonly bloqueMovimientos = BLOQUE_MOVIMIENTOS;
  protected readonly bloqueRiesgo = BLOQUE_RIESGO;
  protected readonly tituloVolatilidad = TITULO_VOLATILIDAD_PERFIL;
  protected readonly fuente = FUENTE_RESULTADO;
  protected readonly prefijoFuente = PREFIJO_FUENTE_RESULTADO;

  protected readonly lineas = computed(
    () => lineasResultado(this.hoy(), this.propuesta(), this.tituloHoy(), this.titulo()),
    { equal: mismasLineas },
  );
  /** Con las demoras del prototipo: cada ventana y cada distribución piden el valor de unidad de sus portafolios */
  protected readonly consultando = computed(() =>
    this.casos.consultando('fondos', `${this.ventana()}:${idsHistoricos(this.lineas()).join(',')}`),
  );
  protected readonly h = computed(() => {
    const r = this.rango();
    return r ? this.datos.historicosEntre(this.lineas(), r.desde, r.hasta) : this.datos.historicos(this.lineas(), this.ventana());
  });
  /**
   * Los bloques de detalle en la página (composición por clase de activo, qué saldría y qué entraría, riesgo y
   * comportamiento con datos pasados, y la fuente). Ocultos desde el 14-dic-2026: el resumen de la estrategia los
   * presenta. Para volver a mostrarlos como estaban, true.
   */
  protected readonly conDetalle = false;
  /** El aviso «Simulación para la conversación, no una recomendación» arriba. Oculto desde el 14-dic-2026; true lo devuelve */
  protected readonly conAviso = false;
  protected readonly vista = computed(() =>
    vistaResultado({
      d: this.d(),
      h: this.h(),
      saldos: this.saldos(),
      propuesta: this.propuesta(),
      conCambios: this.conCambios(),
    }),
  );
  protected readonly tituloResumen = TITULO_RESUMEN_ESTRATEGIA;
  protected readonly ayudaResumen = AYUDA_RESUMEN_ESTRATEGIA;
  protected readonly sinDatos = SIN_DATOS_ESTRATEGIA;
  protected readonly leyendaResumen = LEYENDA_RESUMEN_ESTRATEGIA;
  /** El resumen para el cliente: composición, qué sale y qué entra, y cómo se habría comportado */
  protected readonly diapositivas = computed(() => {
    const v = this.vista();
    const h = this.h();
    const ok = v.armada && h?.alineados;
    return diapositivasEstrategia({
      tituloHoy: this.tituloHoy(),
      titulo: this.titulo(),
      compHoy: v.compHoy,
      compPropuesta: v.compPropuesta,
      mov: v.mov,
      nombres: this.nombres(),
      pesosHoy: this.hoy(),
      pesosNueva: this.propuesta(),
      serieHoy: ok ? (h.alineados?.porLinea['hoy'] ?? []) : [],
      seriePropuesta: ok ? (h.alineados?.porLinea['propuesta'] ?? []) : [],
      metricasHoy: ok ? (h.metricas['hoy'] ?? null) : null,
      metricasPropuesta: ok ? (h.metricas['propuesta'] ?? null) : null,
      lectura: v.lectura,
      alertar: this.alertaPerfil(),
      periodo: this.periodo(),
      camino: this.camino(),
    });
  });
  /** Lo cerrado (marca de venta de Contigo o, sin ella, el nombre): si la distribución saca plata de ahí, se avisa */
  private readonly marcas = computed(() => marcasVentaPorPortafolio(this.d().diagnostico.pos.posiciones));
  protected readonly cerrado = computed(() => {
    const marcas = this.marcas();
    const nombres = this.nombres();
    return (id: string) => esCerrado({ name: nombres(id), disponible: marcas.get(id.toUpperCase()) ?? null });
  });
  protected readonly pieHoy = computed(() => this.pie(this.hoy()));
  protected readonly piePropuesta = computed(() => this.pie(this.propuesta()));

  private periodo(): string {
    const r = this.rango();
    return r ? `entre el ${fmtFecha(r.desde)} y el ${fmtFecha(r.hasta)}` : textoVentana(this.ventana());
  }

  private pie(p: Pesos): PieColumna {
    return {
      zona: repartoDePesos(this.d(), p, 'zona'),
      moneda: repartoDePesos(this.d(), p, 'moneda'),
    };
  }
}
