import { PieChart } from 'echarts/charts';
import { TooltipComponent } from 'echarts/components';
import { type EChartsType, init, use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';

/**
 * Registro de ECharts para la dona del detalle (importación modular): torta, tooltip y canvas, como producción.
 * Producción usa ECharts 6 con su tema por defecto, así que aquí no se aplica el tema v5 del Monitor.
 */
use([PieChart, TooltipComponent, CanvasRenderer]);

export function iniciarDona(elemento: HTMLElement): EChartsType {
  return init(elemento);
}

export type { EChartsType } from 'echarts/core';
