// Lógica de «Calibrar» en la distribución de Autogestión (Calibrador de Wealth Navigator, validación con asesores de
// diciembre de 2026): el asesor fija un límite de volatilidad (la banda de un perfil o una máxima) y los porcentajes de
// la lista se acomodan moviendo lo menos posible (calibrador.ts). Es una herramienta de configuración, no una
// recomendación: no elige portafolios ni mira rentabilidades, y el asesor puede cambiar o deshacer lo calibrado. Usa las
// mismas series y la misma ventana que la simulación de abajo, así que lo calibrado cae en la banda que muestra el
// termómetro. Sin la plantilla.
import type { Seccion } from '../../interfaces/seccion';
import { fmtPct } from '../portafolios/formato';
import { BANDAS_PERFIL, type PerfilRiesgo } from '../portafolios/volatilidad';
import {
  calibrar,
  esCerrado,
  REGLAS_CALIBRADOR,
  type LimiteCalibrar,
  type ResultadoCalibrar,
} from './calibrador';
import { fechasVentana, VENTANAS_HISTORICO, type Punto, type VentanaHistorico } from './historico';
import type { Pesos } from './propuesta';
import { valoradoSegunContigo } from './valorados-a-mercado';

export type OpcionLimite = PerfilRiesgo | 'maxima';

const pct = (v: number) => `${v.toLocaleString('es-CO', { maximumFractionDigits: 1 })} %`;

/** «hasta 3 %», «de 3 % a 8,5 %», «desde 8,5 %» */
export function textoBanda(perfil: PerfilRiesgo): string {
  const b = BANDAS_PERFIL.find((x) => x.perfil === perfil)!;
  if (b.desde <= 0 && b.hasta !== null) return `hasta ${pct(b.hasta * 100)}`;
  if (b.hasta === null) return `desde ${pct(b.desde * 100)}`;
  return `de ${pct(b.desde * 100)} a ${pct(b.hasta * 100)}`;
}

/** El límite con que arranca: el perfil del cliente si tiene uno solo; si no, una máxima */
export function opcionInicial(perfiles: readonly PerfilRiesgo[]): OpcionLimite {
  const unicos = [...new Set(perfiles)];
  return unicos.length === 1 ? unicos[0]! : 'maxima';
}

export const MAXIMA_INICIAL = 8.5;
/** La máxima con que arranca el campo: «8,5» */
export const textoMaximaInicial = () => String(MAXIMA_INICIAL).replace('.', ',');

/** El perfil del cliente si tiene uno solo */
export const miPerfil = (perfiles: readonly PerfilRiesgo[]): PerfilRiesgo | null =>
  [...new Set(perfiles)].length === 1 ? perfiles[0]! : null;

/** La máxima escrita, en %, y si está entre 1 % y 40 % */
export function leerMaxima(maxima: string): { valor: number; valida: boolean } {
  const valor = Number(maxima.replace(',', '.'));
  return { valor, valida: Number.isFinite(valor) && valor >= 1 && valor <= 40 };
}

/** El límite elegido; null con una máxima que no vale */
export function limiteDe(opcion: OpcionLimite, maxima: string): LimiteCalibrar | null {
  if (opcion !== 'maxima') return { tipo: 'perfil', perfil: opcion };
  const m = leerMaxima(maxima);
  return m.valida ? { tipo: 'maxima', volatilidad: m.valor / 100 } : null;
}

/** «1 año», «3 años», «5 años» */
export const etiquetaVentana = (ventana: VentanaHistorico) =>
  VENTANAS_HISTORICO.find((v) => v.id === ventana)?.etiqueta ?? ventana;

/** Las fechas de la consulta: las mismas de la simulación de abajo (la consulta ya está en caché). `hoy`: yyyy-mm-dd */
export const fechasCalibrador = (ventana: VentanaHistorico, hoy: string) =>
  fechasVentana(ventana, hoy);

/** Los mismos portafolios que pide la simulación de abajo */
export const idsSeriesCalibrador = (hoy: Pesos, propuesta: Pesos, evaluar: (p: Pesos) => Pesos) => [
  ...new Set([...Object.keys(hoy), ...Object.keys(evaluar(propuesta))]),
];

/** La marca de venta de Contigo de un portafolio de la lista (null: sin marca; ver esCerrado) */
export type MarcaVenta = (id: string) => boolean | null;

const sinMarca: MarcaVenta = () => null;

/** Los portafolios de la lista cerrados (la marca de venta de Contigo o, sin ella, el nombre): no se mueven */
export const cerradosDe = (
  ids: readonly string[],
  nombres: (id: string) => string,
  marcaVenta: MarcaVenta = sinMarca,
) => new Set(ids.filter((id) => esCerrado({ name: nombres(id), disponible: marcaVenta(id) })));

/** Lo calibrado: el resultado, la lista de antes (para deshacer) y la lista a la que aplica */
export interface HechoCalibrador {
  resultado: ResultadoCalibrar;
  /** La lista de antes de calibrar; null si no se cambió nada */
  previo: Pesos | null;
  /** La lista (en JSON) mientras la cual el resultado sigue vigente */
  aplicada: string | null;
}

/**
 * Calibra con lo que hay. `series`: la consulta de valores de unidad (undefined mientras se consulta). Devuelve null si
 * no se puede todavía (sin límite, o sin series y sin una respuesta vacía); `aplicar`: los pesos nuevos para la lista
 */
export function ejecutarCalibrador(e: {
  limite: LimiteCalibrar | null;
  series: Seccion<Readonly<Record<string, readonly Punto[]>>> | undefined;
  hoy: Pesos;
  propuesta: Pesos;
  evaluar: (p: Pesos) => Pesos;
  cerrados: ReadonlySet<string>;
  fijosAsesor: ReadonlySet<string>;
}): { hecho: HechoCalibrador; aplicar: Pesos | null } | null {
  const series = e.series?.estado === 'ok' ? e.series.datos : null;
  if (!e.limite || (!series && e.series?.estado !== 'sin-datos')) return null;
  const resultado = calibrar({
    series: series ?? {},
    hoy: e.hoy,
    propuesta: e.propuesta,
    evaluar: e.evaluar,
    fijos: new Set([...e.cerrados, ...e.fijosAsesor]),
    limite: e.limite,
  });
  return resultado.estado === 'calibrada'
    ? {
        hecho: { resultado, previo: e.propuesta, aplicada: JSON.stringify(resultado.pesos) },
        aplicar: resultado.pesos,
      }
    : {
        hecho: { resultado, previo: null, aplicada: JSON.stringify(e.propuesta) },
        aplicar: null,
      };
}

/** Lo calibrado se muestra mientras la lista siga como quedó; si el asesor la cambia, deja de aplicar */
export const vigente = (hecho: HechoCalibrador | null, propuesta: Pesos) =>
  hecho && (hecho.aplicada === null || hecho.aplicada === JSON.stringify(propuesta)) ? hecho : null;

/** El botón «Calibrar» no se puede usar: sin límite, consultando o con error en los valores de unidad */
export const calibrarDeshabilitado = (
  limite: LimiteCalibrar | null,
  series: Seccion<unknown> | undefined,
) => !limite || series === undefined || series.estado === 'error';

export const TITULO_CALIBRADOR = 'Calibrar con un límite de volatilidad';
export const ARIA_CALIBRADOR = 'Calibrar con un límite de volatilidad';
export const explicacionCalibrador = (ventana: VentanaHistorico) =>
  `Mueve lo menos posible los porcentajes de los portafolios de la lista hasta que la volatilidad con datos pasados (${etiquetaVentana(ventana)}, la misma de la simulación) quede dentro del límite. No elige portafolios ni mira rentabilidades: es una herramienta de configuración, no una recomendación, y la distribución la decide el cliente.`;
export const ARIA_CERRAR_CALIBRADOR = 'Cerrar el calibrador';
export const LEYENDA_LIMITE = 'Límite';
export const ARIA_LIMITE = 'Límite de volatilidad';

/** «Moderado · de 3 % a 8,5 % · su perfil» */
export const textoOpcionLimite = (perfil: PerfilRiesgo, mio: PerfilRiesgo | null) =>
  `${BANDAS_PERFIL.find((b) => b.perfil === perfil)!.etiqueta} · ${textoBanda(perfil)}${mio === perfil ? ' · su perfil' : ''}`;

export const OTRA_MAXIMA = 'Otra volatilidad máxima';
export const ARIA_MAXIMA = 'Volatilidad máxima en %';
export const MAXIMA_INVALIDA = 'Escribe una volatilidad entre 1 % y 40 %.';

/** Por qué no arranca con su perfil; null si tiene uno solo */
export const textoSinPerfil = (perfiles: readonly PerfilRiesgo[]) =>
  miPerfil(perfiles)
    ? null
    : perfiles.length
      ? 'Sus contratos tienen perfiles distintos: elige el límite.'
      : 'El journey no tiene el perfil del cliente: elige el límite.';

export const LEYENDA_NO_MOVER = 'No mover';
/** «Renta Fija Ejemplo (25 %)» */
export const textoNoMover = (nombre: string, pctLista: number) => `${nombre} (${pct(pctLista)})`;
export const TEXTO_CERRADO = '· cerrado hasta su vencimiento';
/** Contigo lo marca sin venta y el nombre no dice de qué tipo es */
export const TEXTO_CERRADO_SIN_VENTA = '· Contigo no permite venderlo hoy';

/** Por qué no se mueve un portafolio cerrado de la lista */
export const textoCerrado = (nombre: string, disponible: boolean | null) =>
  valoradoSegunContigo({ name: nombre, disponible })?.tipo === 'sin-venta'
    ? TEXTO_CERRADO_SIN_VENTA
    : TEXTO_CERRADO;

/** Deja fijo o suelta un portafolio */
export function alternarFijo(fijos: ReadonlySet<string>, id: string, fijo: boolean): Set<string> {
  const s = new Set(fijos);
  if (fijo) s.add(id);
  else s.delete(id);
  return s;
}

export const BOTON_CALIBRAR = 'Calibrar';
export const TRAYENDO_VALORES = 'Trayendo los valores de unidad…';
export const textoErrorCalibrador = (mensaje: string) =>
  `No se pudo calibrar: Contigo no entregó los valores de unidad (${mensaje}).`;
export const DESHACER = 'Deshacer';

export const NOTA_REGLAS = `Reglas provisionales, pendientes de confirmar con Inversiones y Riesgos: cada portafolio que se mueve queda entre ${REGLAS_CALIBRADOR.minimo} % y ${REGLAS_CALIBRADOR.maximo} % (para quitar uno, sácalo de la lista); los cerrados hasta su vencimiento no se mueven; los porcentajes quedan enteros; las bandas por perfil son las provisionales del termómetro.`;

/** El texto del resultado y si es un aviso (tono de advertencia) o un logro */
export function textoResultado(
  r: ResultadoCalibrar,
  nombres: (id: string) => string,
): { texto: string; aviso: boolean } {
  switch (r.estado) {
    case 'calibrada':
      return {
        aviso: false,
        texto: `Listo: la volatilidad pasa de ${fmtPct(r.antes)} a ${fmtPct(r.despues)} moviendo ${r.movidos} ${r.movidos === 1 ? 'punto' : 'puntos'}.${
          r.maximo > REGLAS_CALIBRADOR.maximo
            ? ` Con tan pocos portafolios que se mueven, el máximo por portafolio subió a ${r.maximo} %.`
            : ''
        } Revisa abajo la composición, qué sale y qué entra, y el termómetro.`,
      };
    case 'dentro':
      return {
        aviso: false,
        texto: `Ya está dentro del límite: su volatilidad es ${fmtPct(r.volatilidad)}. No hay nada que mover.`,
      };
    case 'no-alcanza': {
      const reglas = `entre ${REGLAS_CALIBRADOR.minimo} % y ${REGLAS_CALIBRADOR.maximo} % cada uno`;
      return {
        aviso: true,
        texto:
          r.direccion === 'bajar'
            ? `Con estos portafolios y las reglas (${reglas}) la volatilidad no baja de ${fmtPct(r.mejor)}; la de la lista es ${fmtPct(r.antes)}. Agrega uno de menor volatilidad, como uno de renta fija o de liquidez, o deja menos portafolios sin mover. No se cambió nada.`
            : `Con estos portafolios y las reglas (${reglas}) la volatilidad no sube de ${fmtPct(r.mejor)}; la de la lista es ${fmtPct(r.antes)}. Agrega uno de mayor volatilidad o deja menos portafolios sin mover. No se cambió nada.`,
      };
    }
    case 'sin-margen':
      return {
        aviso: true,
        texto:
          'Hacen falta al menos dos portafolios que se puedan mover. Agrega otro o deja menos sin mover.',
      };
    case 'sin-datos':
      return {
        aviso: true,
        texto: r.sinSerie.length
          ? `Contigo no trae el valor de unidad de ${r.sinSerie.map(nombres).join(', ')}: con ${r.sinSerie.length === 1 ? 'él' : 'ellos'} en la lista no se puede calibrar.`
          : 'No hay suficientes valores de unidad en el periodo para medir la volatilidad.',
      };
  }
}
