/**
 * Lo que la revisión de estrategia usa de los cálculos del navegador de portafolios de Monitor: los periodos del
 * selector y las estadísticas de una serie por ventana (cambio, efectivo anual, días al alza, máxima caída y años).
 * Sin dependencias de la interfaz.
 *
 * Port parcial de Wealth Navigator (calculos.ts): solo estas piezas; el resto del navegador no se usa en el journey.
 */
import type { PeriodoId } from '../../interfaces/contigo';

const DIA = 86_400_000;
const ms = (f: string) => Date.parse(`${f}T00:00:00Z`);

/** Los periodos del selector, en el orden en que se muestran (el año corrido, entre 6 y 12 meses, como en Monitor) */
export const PERIODOS = [
  { id: '3m', etiqueta: 'Últimos 3 meses', corta: '3 m' },
  { id: '6m', etiqueta: 'Últimos 6 meses', corta: '6 m' },
  { id: 'ytd', etiqueta: 'Año corrido', corta: 'YTD' },
  { id: '12m', etiqueta: 'Últimos 12 meses', corta: '12 m' },
  { id: '24m', etiqueta: 'Últimos 24 meses', corta: '24 m' },
  { id: 'inicio', etiqueta: 'Desde el inicio', corta: 'Inicio' },
] as const satisfies readonly { id: PeriodoId; etiqueta: string; corta: string }[];

/** Un periodo del selector (sin el último movimiento ni el personalizado) */
export type PeriodoFijo = (typeof PERIODOS)[number]['id'];

/** Una ventana de la tabla bajo cada gráfica */
export interface DefVentana {
  id: '30d' | '90d' | '180d' | 'ytd' | '365d' | 'periodo';
  /** Días calendario hacia atrás desde el último dato; null en el año corrido y en el periodo elegido */
  dias: number | null;
  etiqueta: string;
  /** El encabezado en el celular y en las tarjetas */
  corto: string;
  /** El encabezado en la tabla */
  largo: string;
}

/**
 * Ventanas de la tabla bajo cada gráfica, hacia atrás desde el último dato: 30, 90 y 180 días, el año corrido (desde
 * el cierre del año anterior al del último dato) y el último año
 */
export const VENTANAS: DefVentana[] = [
  { id: '30d', dias: 30, etiqueta: '30 días', corto: '30 d', largo: 'Últimos 30 días' },
  { id: '90d', dias: 90, etiqueta: '90 días', corto: '90 d', largo: 'Últimos 90 días' },
  { id: '180d', dias: 180, etiqueta: '180 días', corto: '180 d', largo: 'Últimos 180 días' },
  { id: 'ytd', dias: null, etiqueta: 'Año corrido', corto: 'YTD', largo: 'Año corrido (YTD)' },
  { id: '365d', dias: 365, etiqueta: 'Año', corto: '1 año', largo: 'Último año' },
];

/** El periodo elegido completo, de su primer a su último dato: la primera columna de la tabla */
export const VENTANA_PERIODO: DefVentana = {
  id: 'periodo',
  dias: null,
  etiqueta: 'Periodo seleccionado',
  corto: 'Periodo',
  largo: 'Periodo seleccionado',
};

/**
 * Las ventanas de las tablas bajo las gráficas del navegador: primero el periodo elegido (lo que muestra la gráfica) y
 * después las fijas, contadas hacia atrás desde el último dato
 */
export const VENTANAS_TABLA: readonly DefVentana[] = [VENTANA_PERIODO, ...VENTANAS];

/** Días que la serie puede empezar después del inicio de la ventana (fines de semana, festivos) y aun así contarla */
const HOLGURA_VENTANA_DIAS = 5;

export interface EstadisticaVentana {
  id: DefVentana['id'];
  /** Días de la ventana: los fijos o, en el año corrido y el periodo elegido, los que alcanzó la serie */
  dias: number;
  etiqueta: string;
  /** Cambio del valor en la ventana (0,005 = 0,5 %) */
  cambio: number;
  /** El cambio llevado a efectivo anual */
  ea: number;
  /** Días en que el valor subió frente al dato anterior; null si no aplica (una tasa siempre sube) o no hay serie */
  positivos: number | null;
  /** Días con dato comparable en la ventana */
  conDato: number;
  /** positivos / conDato */
  pctPositivos: number | null;
  /** La mayor caída de la ventana y su recuperación; null si no aplica (una tasa se acumula) o no hay serie diaria */
  caida: CaidaMaxima | null;
}

/** La mayor caída de una serie: de su punto más alto al más bajo que vino después, y si volvió a ese punto alto */
export interface CaidaMaxima {
  /** Cambio del pico al piso (−0,084 = −8,4 %); 0 si la serie nunca cayó */
  caida: number;
  pico: { fecha: string; valor: number };
  piso: { fecha: string; valor: number };
  /** Días calendario del pico al piso */
  diasCaida: number;
  /** Primer día, después del piso, en que el valor volvió al del pico; null si al último dato todavía no vuelve */
  recuperacion: string | null;
  /** Días calendario del piso a la recuperación; null sin recuperar */
  diasRecuperacion: number | null;
}

/**
 * Máxima caída de una serie (drawdown): recorre la serie con el máximo alcanzado hasta cada día y se queda con la
 * mayor distancia a él; luego busca el primer día que vuelve a ese máximo. null con menos de dos datos.
 */
export function caidaMaxima(
  serie: readonly { fecha: string; valor: number }[],
): CaidaMaxima | null {
  const datos = serie.filter((x) => Number.isFinite(x.valor) && x.valor > 0);
  const primero = datos[0];
  if (!primero || datos.length < 2) return null;
  let pico = primero;
  let mejor = { caida: 0, pico: primero, piso: primero, iPiso: 0 };
  datos.forEach((x, i) => {
    if (x.valor > pico.valor) pico = x;
    const caida = x.valor / pico.valor - 1;
    if (caida < mejor.caida) mejor = { caida, pico, piso: x, iPiso: i };
  });
  const dias = (a: string, b: string) => Math.round((ms(b) - ms(a)) / DIA);
  const vuelta =
    mejor.caida < 0
      ? datos.slice(mejor.iPiso + 1).find((x) => x.valor >= mejor.pico.valor)
      : undefined;
  return {
    caida: mejor.caida,
    pico: { fecha: mejor.pico.fecha, valor: mejor.pico.valor },
    piso: { fecha: mejor.piso.fecha, valor: mejor.piso.valor },
    diasCaida: dias(mejor.pico.fecha, mejor.piso.fecha),
    recuperacion: vuelta?.fecha ?? null,
    diasRecuperacion: vuelta ? dias(mejor.piso.fecha, vuelta.fecha) : null,
  };
}

/** Lo que subió o bajó una serie en un año calendario completo */
export interface RendimientoAnual {
  anio: number;
  /** Del último dato del 31 de diciembre del año anterior (o antes) al del 31 de diciembre del año (0,12 = 12 %) */
  cambio: number;
}

/** Días que el dato de un cierre de año puede estar antes del 31 de diciembre (fines de semana y festivos) */
const HOLGURA_CIERRE_ANIO_DIAS = 7;

/**
 * Rendimiento de cada año calendario que la serie cubre completo: del cierre del año anterior al cierre del año. Un año
 * cuenta si la serie tiene un dato en la última semana de cada cierre (o arranca a más tardar 5 días después del primero,
 * como las ventanas); el año en curso no llega a su cierre y no cuenta (está en «Año corrido»). Nunca se estima un año
 * con menos datos.
 */
export function rendimientosAnuales(
  serie: readonly { fecha: string; valor: number }[],
): RendimientoAnual[] {
  const datos = serie.filter((x) => Number.isFinite(x.valor) && x.valor > 0);
  const primero = datos[0];
  const ultimo = datos.at(-1);
  if (!primero || !ultimo) return [];
  /** El dato vigente al cierre de un año: el último en o antes del 31 de diciembre, si cae en la última semana */
  const cierre = (anio: number, inicial: boolean) => {
    const objetivo = ms(`${anio}-12-31`);
    let x: { fecha: string; valor: number } | undefined;
    for (const d of datos) {
      if (ms(d.fecha) <= objetivo) x = d;
      else break;
    }
    if (x && (objetivo - ms(x.fecha)) / DIA <= HOLGURA_CIERRE_ANIO_DIAS) return x;
    // La serie arranca justo después del cierre (el primer día hábil del año): vale como base, como en las ventanas
    if (inicial && !x && (ms(primero.fecha) - objetivo) / DIA <= HOLGURA_VENTANA_DIAS)
      return primero;
    return null;
  };
  const salida: RendimientoAnual[] = [];
  // Hasta el año del último dato: si la serie llega a su última semana, ese año también está completo
  for (
    let anio = Number(primero.fecha.slice(0, 4));
    anio <= Number(ultimo.fecha.slice(0, 4));
    anio++
  ) {
    const inicio = cierre(anio - 1, true);
    const fin = cierre(anio, false);
    if (inicio && fin && fin !== inicio)
      salida.push({ anio, cambio: fin.valor / inicio.valor - 1 });
  }
  return salida;
}

/** Inicio de una ventana contada desde el último dato: N días antes, o el cierre del año anterior en el año corrido */
const inicioVentana = (v: DefVentana, fin: string) =>
  v.dias !== null ? ms(fin) - v.dias * DIA : ms(`${Number(fin.slice(0, 4)) - 1}-12-31`);

/**
 * Cambio, efectivo anual y días positivos de una serie en cada ventana (30, 90 y 180 días, el año corrido y el último
 * año; la del periodo elegido es la serie completa). null en una ventana cuando la serie no la cubre (el periodo
 * elegido es más corto): no se estima con menos datos.
 */
export function estadisticasVentanas(
  serie: readonly { fecha: string; valor: number }[],
  ventanas: readonly DefVentana[] = VENTANAS,
): (EstadisticaVentana | null)[] {
  const datos = serie.filter((x) => Number.isFinite(x.valor) && x.valor > 0);
  const fin = datos.at(-1);
  const primero = datos[0];
  return ventanas.map((v) => {
    if (!fin || !primero) return null;
    const { id, etiqueta } = v;
    // Base: el último dato en o antes del inicio de la ventana; si la serie arranca un poco después, su primer dato.
    // El periodo elegido es la serie completa
    let base = -1;
    if (id === 'periodo') base = 0;
    else {
      const objetivo = inicioVentana(v, fin.fecha);
      for (let i = 0; i < datos.length; i++) {
        if (ms(datos[i]?.fecha ?? '') <= objetivo) base = i;
        else break;
      }
      if (base < 0) {
        if ((ms(primero.fecha) - objetivo) / DIA > HOLGURA_VENTANA_DIAS) return null;
        base = 0;
      }
    }
    const inicio = datos[base];
    if (!inicio || inicio === fin) return null;
    const cambio = fin.valor / inicio.valor - 1;
    const transcurridos = (ms(fin.fecha) - ms(inicio.fecha)) / DIA;
    let positivos = 0;
    let conDato = 0;
    for (let i = base + 1; i < datos.length; i++) {
      const a = datos[i - 1];
      const b = datos[i];
      if (!a || !b) continue;
      conDato++;
      if (b.valor > a.valor) positivos++;
    }
    return {
      id,
      dias: v.dias ?? Math.round(transcurridos),
      etiqueta,
      cambio,
      ea: Math.pow(1 + cambio, 365 / transcurridos) - 1,
      positivos,
      conDato,
      pctPositivos: conDato ? positivos / conDato : 0,
      caida: caidaMaxima(datos.slice(base)),
    };
  });
}
