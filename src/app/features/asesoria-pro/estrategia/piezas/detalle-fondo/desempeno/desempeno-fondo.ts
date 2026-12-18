import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { EChartsCoreOption } from '@features/monitor/utils/echarts';
import { Grafica } from '@features/monitor/components/comunes/grafica/grafica';
import {
  activosDetalle,
  CONSULTANDO_VALOR_UNIDAD,
  desempenoDetalle,
  ENLACE_MONITOR_DETALLE,
  ETIQUETA_INDICADORES,
  FondoAbierto,
  FUENTE_DETALLE,
  fechasDetalle,
  lineaDelCliente,
  NOTA_DETALLE,
  PERIODOS_FONDO,
  PeriodoFondo,
  periodoInicial,
  PREFIJO_DEL_CLIENTE,
  PREFIJO_FUENTE_DETALLE,
  tablaDetalle,
  textoSinSerie,
} from '../../../logica/estrategia/detalle-fondo';
import { CasosEstrategia } from '../../../state/casos-estrategia';
import { DatosEstrategia } from '../../../state/datos-estrategia';
import { ChipPeriodo } from '../../chip-periodo/chip-periodo';
import { Fuente } from '../../fuente/fuente';
import { TablaComparativa } from '../tabla-comparativa/tabla-comparativa';
import { opcionesValorUnidad } from './grafica-valor-unidad';

/**
 * Pestaña «Desempeño» del detalle de un portafolio (Desempeno de DetalleFondo en Wealth Navigator): lo que el cliente
 * tiene en él, el selector de periodos de Monitor, las cifras del periodo, la gráfica del valor de la unidad y la tabla
 * de ventanas. Todo es del portafolio, no del dinero del cliente.
 */
@Component({
  selector: 'nc-es-desempeno-fondo',
  imports: [RouterLink, Grafica, ChipPeriodo, Fuente, TablaComparativa],
  templateUrl: './desempeno-fondo.html',
  styleUrl: './desempeno-fondo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DesempenoFondo {
  private readonly datos = inject(DatosEstrategia);
  private readonly casos = inject(CasosEstrategia);

  readonly f = input.required<FondoAbierto>();

  protected readonly periodos = PERIODOS_FONDO;
  protected readonly textos = {
    delCliente: PREFIJO_DEL_CLIENTE,
    enlace: ENLACE_MONITOR_DETALLE,
    indicadores: ETIQUETA_INDICADORES,
    consultando: CONSULTANDO_VALOR_UNIDAD,
    nota: NOTA_DETALLE,
    fuente: FUENTE_DETALLE,
    prefijoFuente: PREFIJO_FUENTE_DETALLE,
  };

  protected readonly periodo = linkedSignal<PeriodoFondo>(() => periodoInicial(this.f()));

  /** Una sola consulta de 24 meses: la gráfica toma el periodo y la tabla de ventanas, su último año */
  private readonly series = computed(() => {
    const { desde, hasta } = fechasDetalle(this.datos.hoy);
    return this.datos.seriesFondos([this.f().id], desde, hasta);
  });

  protected readonly d = computed(() => {
    const id = this.f().id;
    const periodo = this.periodo();
    return desempenoDetalle({
      id,
      periodo,
      hoy: this.datos.hoy,
      series: this.series(),
      metricas: { estado: 'ok', datos: this.datos.metricas(periodo, activosDetalle(id)) },
    });
  });

  /** Con las demoras del prototipo, mientras llega el valor de unidad del portafolio: sus cifras dicen «…» */
  protected readonly consultando = computed(() => this.casos.consultando('fondos', this.f().id));
  protected readonly kpis = computed(() =>
    this.consultando() ? this.d().kpis.map((k) => ({ ...k, v: '…', mal: false })) : this.d().kpis,
  );

  protected readonly delCliente = computed(() => {
    const p = this.f().delCliente;
    return p ? lineaDelCliente(p) : null;
  });

  protected readonly sinSerie = computed(() => textoSinSerie(this.series()));

  protected readonly opciones = computed<EChartsCoreOption>(() => {
    const d = this.d();
    return opcionesValorUnidad(d.serie, d.baja);
  });

  protected readonly tabla = computed(() => tablaDetalle(this.f(), this.d().toda));

  protected readonly fin = computed(() => this.d().serie.at(-1)?.fecha ?? null);
}
