// Las opciones de ECharts de la gráfica del valor de la unidad en el detalle de un portafolio (la LineChart de recharts
// en DetalleFondo de Wealth Navigator): ejes sin líneas, el mes en el eje horizontal, el valor sin decimales en el
// vertical, un cursor punteado y el tooltip con la fecha y el valor de la unidad. ECharts pinta en un canvas, así que los
// colores del tema oscuro del journey van explícitos.
import type { EChartsCoreOption } from '@features/monitor/utils/echarts';
import type { Punto } from '../../../logica/estrategia/historico';
import {
  ETIQUETA_VALOR_UNIDAD,
  fmtEjeUnidad,
  fmtMesEje,
  fmtUnidad,
} from '../../../logica/estrategia/detalle-fondo';
import { fmtFecha } from '../../../logica/portafolios/formato';

/** Los colores del tema oscuro del journey (`styles/_tema.scss`) que usa la gráfica */
const COLOR = {
  primary: '#00c73d',
  destructive: '#ff6b6e',
  mutedForeground: '#a3a8ac',
  foreground: '#ffffff',
  popover: '#383838',
  border: 'rgba(255, 255, 255, 0.1)',
} as const;

const FUENTE = "'Open Sans', ui-sans-serif, system-ui, sans-serif";

interface ParametroEje {
  dataIndex: number;
}

/** El tooltip: «20 nov 2026» y «Valor de la unidad $ 11.627,71» (solo fechas y cifras, sin texto del usuario) */
function tooltip(serie: readonly Punto[], p: ParametroEje | ParametroEje[]): string {
  const punto = serie[(Array.isArray(p) ? p[0] : p)?.dataIndex ?? -1];
  if (!punto) return '';
  return (
    `<p style="margin:0;font-weight:600;color:${COLOR.foreground}">${fmtFecha(punto.fecha)}</p>` +
    `<p style="margin:2px 0 0;color:${COLOR.mutedForeground}">${ETIQUETA_VALOR_UNIDAD} ` +
    `<span style="font-weight:600;font-variant-numeric:tabular-nums;color:${COLOR.foreground}">` +
    `${fmtUnidad(punto.valor)}</span></p>`
  );
}

/** `baja`: la unidad bajó en el periodo y la línea va en rojo */
export function opcionesValorUnidad(serie: readonly Punto[], baja: boolean): EChartsCoreOption {
  const color = baja ? COLOR.destructive : COLOR.primary;
  const eje = { color: COLOR.mutedForeground, fontSize: 11, fontFamily: FUENTE };
  return {
    animation: false,
    textStyle: { fontFamily: FUENTE },
    grid: { top: 8, right: 12, bottom: 0, left: 4, containLabel: true },
    tooltip: {
      trigger: 'axis',
      confine: true,
      axisPointer: { type: 'line', lineStyle: { color: COLOR.mutedForeground, type: [3, 3] } },
      backgroundColor: COLOR.popover,
      borderColor: COLOR.border,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { fontSize: 12, fontFamily: FUENTE, color: COLOR.foreground, lineHeight: 16 },
      extraCssText:
        'border-radius:16px;box-shadow:0 10px 15px -3px rgba(0,0,0,.1),0 4px 6px -4px rgba(0,0,0,.1);line-height:16px;font-size:12px',
      formatter: (p: ParametroEje | ParametroEje[]) => tooltip(serie, p),
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: serie.map((p) => p.fecha),
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { ...eje, margin: 10, hideOverlap: true, formatter: fmtMesEje },
    },
    yAxis: {
      type: 'value',
      scale: true,
      splitNumber: 4,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { ...eje, formatter: fmtEjeUnidad },
    },
    series: [
      {
        type: 'line',
        name: ETIQUETA_VALOR_UNIDAD,
        data: serie.map((p) => p.valor),
        showSymbol: false,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: { width: 2, color },
        itemStyle: { color, borderColor: COLOR.foreground, borderWidth: 2 },
        emphasis: { scale: false, lineStyle: { width: 2 } },
      },
    ],
  };
}
