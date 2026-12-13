// La geometría de la gráfica histórica de Alternativas, dibujada a mano en SVG con las mismas reglas de la gráfica de
// líneas del laboratorio de Lovable (Recharts): eje vertical con dominio automático y 5 marcas «lindas», eje de fechas
// de puntos (la primera fecha en el borde izquierdo y la última en el derecho) con las marcas que caben de derecha a
// izquierda dejando 40 px entre ellas, y márgenes de 8 px arriba y a la derecha. Sin la plantilla.
import type { FilaHistorica } from '../../../logica/estrategia/grafica-historica';

/** Alto del área de la gráfica (h-56) */
export const ALTO_GRAFICA = 224;
const MARGEN_ARRIBA = 8;
const MARGEN_DERECHA = 8;
/** Alto del eje de fechas (el de Recharts por defecto) */
const ALTO_EJE_X = 30;
/** Separación mínima entre las etiquetas de fecha */
const SEPARACION_FECHAS = 40;
/** Tamaño de letra de las marcas de los ejes */
const LETRA_EJES = 11;

/** Redondea el ruido de la coma flotante (0,1 + 0,2) */
const limpio = (v: number) => Math.round(v * 1e10) / 1e10;

const digitos = (v: number) => (v === 0 ? 1 : Math.floor(Math.log10(Math.abs(v))) + 1);

/** El paso de las marcas: el paso aproximado subido al siguiente múltiplo «lindo» (getFormatStep de Recharts) */
function pasoLindo(aproximado: number, correccion: number): number {
  if (aproximado <= 0) return 0;
  const n = digitos(aproximado);
  const potencia = 10 ** n;
  const escala = n !== 1 ? 0.05 : 0.1;
  return limpio(
    (Math.ceil(limpio(aproximado / potencia / escala)) + correccion) * escala * potencia,
  );
}

function pasoYExtremos(
  min: number,
  max: number,
  cantidad: number,
  correccion = 0,
): { paso: number; desde: number; hasta: number } {
  const paso = pasoLindo((max - min) / (cantidad - 1), correccion);
  if (!paso) return { paso: 0, desde: min, hasta: max };
  let medio = 0;
  if (!(min <= 0 && max >= 0)) {
    medio = limpio((min + max) / 2);
    medio = limpio(medio - (medio % paso));
  }
  let abajo = Math.ceil(limpio((medio - min) / paso));
  let arriba = Math.ceil(limpio((max - medio) / paso));
  const total = abajo + arriba + 1;
  if (total > cantidad) return pasoYExtremos(min, max, cantidad, correccion + 1);
  if (total < cantidad) {
    if (max > 0) arriba += cantidad - total;
    else abajo += cantidad - total;
  }
  return { paso, desde: limpio(medio - abajo * paso), hasta: limpio(medio + arriba * paso) };
}

/** Las marcas de un eje numérico con dominio automático (getNiceTickValues de Recharts) */
export function marcasNumericas(min: number, max: number, cantidad = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  const [a, b] = min <= max ? [min, max] : [max, min];
  if (a === b) {
    const medio = Math.floor((cantidad - 1) / 2);
    const base = Math.abs(a) < 1 && a !== 0 ? 10 ** (digitos(a) - 1) : 1;
    const centro = a === 0 ? 0 : Math.floor(a / base) * base;
    return Array.from({ length: cantidad }, (_, i) => limpio(centro + (i - medio) * base));
  }
  const { paso, desde, hasta } = pasoYExtremos(a, b, Math.max(cantidad, 2));
  if (!paso) return [a, b];
  const marcas: number[] = [];
  for (let v = desde; v <= hasta + paso * 0.1; v = limpio(v + paso)) marcas.push(v);
  return marcas;
}

/** Ancho aproximado de un texto de los ejes (11 px): las cifras son más anchas que las letras */
export function anchoTexto(texto: string, px = LETRA_EJES): number {
  let em = 0;
  for (const c of texto) em += /\d/.test(c) ? 0.57 : c === ' ' ? 0.26 : c === '.' ? 0.27 : 0.53;
  return em * px;
}

/**
 * Las fechas que se muestran (interval «preserveEnd» de Recharts): de la última a la primera, cada etiqueta que cabe
 * sin pisar la anterior; la última se corre a la izquierda si no cabe en el borde. `x`: el centro de cada fecha.
 */
export function marcasFechas(
  x: readonly number[],
  textos: readonly string[],
  inicio: number,
  fin: number,
): { i: number; x: number }[] {
  const salida: { i: number; x: number }[] = [];
  let limite = fin;
  for (let i = x.length - 1; i >= 0; i--) {
    const ancho = anchoTexto(textos[i] ?? '');
    let centro = x[i]!;
    if (i === x.length - 1) {
      const sobra = centro + ancho / 2 - limite;
      if (sobra > 0) centro -= sobra;
    }
    if (centro - ancho / 2 >= inicio && centro + ancho / 2 <= limite) {
      salida.unshift({ i, x: centro });
      limite = centro - (ancho / 2 + SEPARACION_FECHAS);
    }
  }
  return salida;
}

/** El área de dibujo, las escalas y las líneas de la gráfica para un ancho dado */
export interface GeometriaHistorica {
  /** Bordes del área de las líneas */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** La x de cada fila */
  xs: number[];
  marcasY: { valor: number; y: number }[];
  marcasX: { i: number; x: number }[];
  /** El trazo de cada línea («M x,y L …») */
  rutas: Record<string, string>;
  /** La y del cero (para la línea de referencia de la rentabilidad móvil) */
  yCero: number | null;
}

export function geometriaHistorica(
  filas: readonly FilaHistorica[],
  ids: readonly string[],
  ancho: number,
  anchoEjeY: number,
  etiquetaX: (fecha: string) => string,
): GeometriaHistorica | null {
  if (ancho <= 0 || filas.length < 2) return null;
  const x0 = anchoEjeY;
  const x1 = Math.max(x0 + 1, ancho - MARGEN_DERECHA);
  const y0 = MARGEN_ARRIBA;
  const y1 = ALTO_GRAFICA - ALTO_EJE_X;
  const valores = filas.flatMap((f) =>
    ids.map((id) => f[id]).filter((v): v is number => typeof v === 'number'),
  );
  if (!valores.length) return null;
  const marcas = marcasNumericas(Math.min(...valores), Math.max(...valores));
  const lo = Math.min(marcas[0] ?? 0, ...valores);
  const hi = Math.max(marcas.at(-1) ?? 1, ...valores);
  const yDe = (v: number) => (hi === lo ? (y0 + y1) / 2 : y1 - ((v - lo) / (hi - lo)) * (y1 - y0));
  const xs = filas.map((_, i) => x0 + (i / (filas.length - 1)) * (x1 - x0));
  const rutas: Record<string, string> = {};
  for (const id of ids) {
    const partes: string[] = [];
    filas.forEach((f, i) => {
      const v = f[id];
      if (typeof v === 'number')
        partes.push(`${partes.length ? 'L' : 'M'}${xs[i]!.toFixed(1)},${yDe(v).toFixed(1)}`);
    });
    rutas[id] = partes.join('');
  }
  return {
    x0,
    x1,
    y0,
    y1,
    xs,
    marcasY: marcas.map((valor) => ({ valor, y: yDe(valor) })),
    marcasX: marcasFechas(
      xs,
      filas.map((f) => etiquetaX(String(f['fecha']))),
      x0,
      x1,
    ),
    rutas,
    yCero: lo <= 0 && hi >= 0 ? yDe(0) : null,
  };
}

/** La fila más cercana a una x del área de las líneas */
export const indiceCercano = (g: Pick<GeometriaHistorica, 'x0' | 'x1' | 'xs'>, x: number) =>
  g.xs.length < 2
    ? 0
    : Math.min(
        g.xs.length - 1,
        Math.max(0, Math.round(((x - g.x0) / (g.x1 - g.x0)) * (g.xs.length - 1))),
      );

/** Separación del tooltip respecto al punto activo */
const SEPARACION_TOOLTIP = 10;

/**
 * Dónde va la caja del tooltip (como Recharts): abajo a la derecha del punto activo; si se sale del área de las
 * líneas, al otro lado, sin pasar del borde izquierdo o de arriba. `x`: la del punto activo; `y`: la del puntero.
 */
export function posicionTooltip(
  g: Pick<GeometriaHistorica, 'x0' | 'x1' | 'y0' | 'y1'>,
  x: number,
  y: number,
  ancho: number,
  alto: number,
): { izq: number; arriba: number } {
  const eje = (v: number, tam: number, min: number, max: number) => {
    const positivo = v + SEPARACION_TOOLTIP;
    const negativo = v - tam - SEPARACION_TOOLTIP;
    return positivo + tam > max ? Math.max(negativo, min) : Math.max(positivo, min);
  };
  return { izq: eje(x, ancho, g.x0, g.x1), arriba: eje(y, alto, g.y0, g.y1) };
}
