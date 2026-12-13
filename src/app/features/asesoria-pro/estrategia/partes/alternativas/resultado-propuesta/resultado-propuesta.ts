import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { Cargando } from '../../../piezas/cargando/cargando';
import { Fuente } from '../../../piezas/fuente/fuente';
import { DatosAlternativas } from '../../../logica/estrategia/alternativas';
import { VentanaHistorico } from '../../../logica/estrategia/historico';
import { idsHistoricos } from '../../../logica/estrategia/historicos';
import { Pesos } from '../../../logica/estrategia/propuesta';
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
import { AlertaPerfil, AvisoSimulacion } from '../comparacion/avisos';
import { Bloque } from '../comparacion/bloque';
import type { PieColumna } from '../comparacion/columna-composicion';
import { ComposicionComparada } from '../comparacion/composicion-comparada';
import { MetricasComparadas } from '../comparacion/metricas-comparadas';
import { QueSaleQueEntra } from '../comparacion/que-sale-que-entra';
import { SelectorVentana } from '../comparacion/selector-ventana';
import { VolatilidadPerfil } from '../comparacion/volatilidad-perfil';
import { GraficaHistorica } from '../grafica-historica/grafica-historica';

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
    MetricasComparadas,
    QueSaleQueEntra,
    SelectorVentana,
    VolatilidadPerfil,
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
  readonly alertaPerfil = input(true);
  /** onVentana de WN */
  readonly cambiarVentana = output<VentanaHistorico>();

  private readonly datos = inject(DatosEstrategia);
  private readonly casos = inject(CasosEstrategia);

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
  protected readonly h = computed(() => this.datos.historicos(this.lineas(), this.ventana()));
  /** Con las demoras del prototipo: cada ventana y cada distribución piden el valor de unidad de sus portafolios */
  protected readonly consultando = computed(() =>
    this.casos.consultando('fondos', `${this.ventana()}:${idsHistoricos(this.lineas()).join(',')}`),
  );
  protected readonly vista = computed(() =>
    vistaResultado({
      d: this.d(),
      h: this.h(),
      saldos: this.saldos(),
      propuesta: this.propuesta(),
      conCambios: this.conCambios(),
    }),
  );
  protected readonly pieHoy = computed(() => this.pie(this.hoy()));
  protected readonly piePropuesta = computed(() => this.pie(this.propuesta()));

  private pie(p: Pesos): PieColumna {
    return {
      zona: repartoDePesos(this.d(), p, 'zona'),
      moneda: repartoDePesos(this.d(), p, 'moneda'),
    };
  }
}
