import type { EChartsCoreOption } from 'echarts/core';
import type { DistribucionRp } from '../interfaces/recomendacion';

/** «Distribución de la inversión» del detalle: la dona del FVP, su leyenda y la lista de FIC (sin estado). */

/** Colores de las gráficas de producción (`graphColors`), en orden */
export const COLORES_DONA: readonly string[] = [
  '#A1DD70',
  '#A4D7E1',
  '#63AABC',
  '#FF9460',
  '#8BA2C1',
  '#F67E7D',
  '#6A7491',
  '#FECD72',
  '#95DBB7',
  '#FFBF9F',
  '#BC6995',
  '#D9D052',
  '#D6C09C',
  '#ED3833',
  '#CBA1D2',
  '#C5D8A4',
  '#368CB5',
  '#00F59F',
  '#F50CC9',
  '#83A488',
];

/** Portafolios que se ven de entrada en cada sección (FVP / FIC) antes de «Ver más» */
export const LIMITE_VISTA_PREVIA = 5;

export interface PorcionDona {
  nombre: string;
  valor: number;
  color: string;
}

export interface DistribucionDetalle {
  /** Portafolios del FVP con su porcentaje, de mayor a menor (la dona y su leyenda) */
  fvp: PorcionDona[];
  /** Fondos de Inversión Colectiva vinculados (sin porcentaje: se vinculan por suscripción) */
  fic: string[];
}

/**
 * Arma la distribución aceptada: los portafolios del FVP y los productos fuera de catálogo («Otro») con porcentaje
 * mayor que cero, ordenados de mayor a menor y con su color; y los FIC vinculados más los FIC fuera de catálogo.
 */
export function armarDistribucion(d: DistribucionRp | null | undefined): DistribucionDetalle {
  const otrosFvp = (d?.otherProducts ?? [])
    .filter((f) => f.fundName.trim() && parseFloat(f.percentage) > 0)
    .map((f) => ({ nombre: f.fundName, valor: parseFloat(f.percentage) }));

  const fvp = [
    ...(d?.fvpSelection ?? []).map((f) => ({
      nombre: f.name || f.id || '',
      valor: parseFloat(String(f.value)),
    })),
    ...otrosFvp,
  ]
    .filter((p) => p.valor > 0)
    .sort((a, b) => b.valor - a.valor)
    .map((p, i) => ({ ...p, color: COLORES_DONA[i % COLORES_DONA.length] }));

  const otrosFic = (d?.otherFicProducts ?? [])
    .filter((f) => f.fundName.trim())
    .map((f) => f.fundName);
  const fic = [
    ...(d?.ficSelection ?? []).filter((f) => f.value).map((f) => f.name || f.id || ''),
    ...otrosFic,
  ];

  return { fvp, fic };
}

/** Los primeros de la lista, o todos si ya se pidió «Ver más» (la dona siempre grafica todos) */
export function visibles<T>(lista: readonly T[], todos: boolean): T[] {
  return todos ? [...lista] : lista.slice(0, LIMITE_VISTA_PREVIA);
}

/** Lo que ECharts pasa al `formatter` del tooltip de la dona */
export interface ParametroDona {
  marker?: unknown;
  name?: string;
  value?: unknown;
}

/** «● Skandia PRO: 21.5%» (el punto de color lo arma ECharts) */
export function tooltipDona(p: ParametroDona): string {
  return `${String(p.marker ?? '')} ${p.name ?? ''}: ${String(p.value ?? '')}%`;
}

/** Dona de producción: anillo del 50 al 90 %, sin etiquetas, tooltip por porción */
export function opcionesDona(porciones: readonly PorcionDona[]): EChartsCoreOption {
  return {
    tooltip: { trigger: 'item', formatter: tooltipDona },
    series: [
      {
        type: 'pie',
        radius: ['50%', '90%'],
        avoidLabelOverlap: false,
        label: { show: false },
        labelLine: { show: false },
        data: porciones.map((p) => ({
          name: p.nombre,
          value: p.valor,
          itemStyle: { color: p.color },
        })),
      },
    ],
  };
}
