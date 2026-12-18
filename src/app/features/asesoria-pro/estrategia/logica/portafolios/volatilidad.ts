/**
 * Volatilidad de los contratos y de todos juntos, y su lectura por perfil (validación con asesores de diciembre de
 * 2026, lote 2). La de un contrato sale de su serie en base 100 de la gráfica, que ya pesa cada portafolio por su
 * saldo día a día: captura la diversificación entre portafolios. La de todos juntos sale de una serie conjunta que
 * pesa cada contrato por su saldo del día anterior. Contigo no la calcula para un contrato ni para el cliente. Sin
 * dependencias de la interfaz.
 */

/** Mínimo de rendimientos entre datos para calcular la volatilidad de un periodo personalizado (indicadores.ts en WN) */
export const MINIMO_RENDIMIENTOS_VOLATILIDAD = 10;

const DIA_MS = 86_400_000;
const msDe = (f: string) => Date.parse(`${f}T00:00:00Z`);

export type PerfilRiesgo = 'conservador' | 'moderado' | 'agresivo';

export interface BandaPerfil {
  perfil: PerfilRiesgo;
  etiqueta: string;
  /** Volatilidad anual desde la que empieza la banda (0,03 = 3 %) */
  desde: number;
  /** Hasta dónde llega; null en la última */
  hasta: number | null;
}

/**
 * Bandas de volatilidad anual por perfil. PROVISIONALES: son las que usa el asesor que validó Monitor (conservador de
 * 0 a 3 %, moderado de 3 a 8,5 % y agresivo por encima); las oficiales las debe entregar Riesgos y se cambian aquí.
 */
export const BANDAS_PERFIL: readonly BandaPerfil[] = [
  { perfil: 'conservador', etiqueta: 'Conservador', desde: 0, hasta: 0.03 },
  { perfil: 'moderado', etiqueta: 'Moderado', desde: 0.03, hasta: 0.085 },
  { perfil: 'agresivo', etiqueta: 'Agresivo', desde: 0.085, hasta: null },
];

/**
 * Volatilidad anual de una serie: la desviación de los rendimientos logarítmicos entre datos, llevada a un año con la
 * frecuencia de la serie (la misma fórmula del indicador «Personalizado»). null con menos de
 * MINIMO_RENDIMIENTOS_VOLATILIDAD rendimientos.
 */
export function volatilidadAnual(
  serie: readonly { fecha: string; valor: number }[],
): number | null {
  const datos = serie.filter((x) => Number.isFinite(x.valor) && x.valor > 0);
  const primero = datos[0];
  const ultimo = datos.at(-1);
  if (!primero || !ultimo) return null;
  const dias = (msDe(ultimo.fecha) - msDe(primero.fecha)) / DIA_MS;
  const rendimientos = datos
    .slice(1)
    .map((x, i) => Math.log(x.valor / (datos[i]?.valor ?? x.valor)));
  if (rendimientos.length < MINIMO_RENDIMIENTOS_VOLATILIDAD || dias <= 0) return null;
  const media = rendimientos.reduce((t, r) => t + r, 0) / rendimientos.length;
  const varianza =
    rendimientos.reduce((t, r) => t + (r - media) ** 2, 0) / (rendimientos.length - 1);
  return Math.sqrt(varianza * (365 / (dias / rendimientos.length)));
}

/** La banda en que cae una volatilidad */
export function perfilDeVolatilidad(v: number): BandaPerfil {
  return (
    BANDAS_PERFIL.find((b) => b.hasta === null || v < b.hasta) ??
    BANDAS_PERFIL[BANDAS_PERFIL.length - 1]!
  );
}

const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * El perfil declarado del contrato como lo escribe Contigo («MODERADO», «Conservador», «Mayor riesgo»…) llevado a una
 * banda; null si no se reconoce (se muestra tal cual, sin alerta).
 */
export function perfilDeclarado(texto: string | null | undefined): PerfilRiesgo | null {
  if (!texto) return null;
  const t = sinTildes(texto);
  if (t.includes('conserv')) return 'conservador';
  if (t.includes('moder')) return 'moderado';
  if (t.includes('agres') || t.includes('arriesg') || t.includes('mayor riesgo')) return 'agresivo';
  return null;
}

/** Lo mínimo de un contrato para su volatilidad: su serie en base 100 con el saldo de cada día */
export interface SerieContratoSaldo {
  numero: string;
  puntos: readonly { fecha: string; indice: number; saldo: number | null }[];
}

/**
 * La serie de todos los contratos juntos (base 100): el rendimiento de cada día es el de cada contrato pesado por su
 * saldo del día anterior, y un contrato sin dato ese día cuenta como quieto. null si algún contrato no trae saldo (no se
 * reparte por partes iguales) o no hay dos contratos con serie.
 */
export function serieConjunta(
  contratos: readonly SerieContratoSaldo[],
): { fecha: string; valor: number }[] | null {
  const conSerie = contratos.filter((c) => c.puntos.length > 1);
  if (conSerie.length < 2) return null;
  if (conSerie.some((c) => c.puntos.some((p) => p.saldo === null))) return null;
  const porFecha = conSerie.map((c) => new Map(c.puntos.map((p) => [p.fecha, p])));
  const fechas = [...new Set(conSerie.flatMap((c) => c.puntos.map((p) => p.fecha)))].sort();
  const previos: ({ indice: number; saldo: number } | null)[] = conSerie.map(() => null);
  const salida: { fecha: string; valor: number }[] = [];
  let valor = 100;
  for (const fecha of fechas) {
    let suma = 0;
    let pesos = 0;
    porFecha.forEach((m, i) => {
      const previo = previos[i];
      const hoy = m.get(fecha);
      if (previo && previo.saldo > 0) {
        const r = hoy ? hoy.indice / previo.indice - 1 : 0;
        suma += previo.saldo * r;
        pesos += previo.saldo;
      }
      if (hoy && hoy.saldo !== null) previos[i] = { indice: hoy.indice, saldo: hoy.saldo };
    });
    if (pesos > 0) valor *= 1 + suma / pesos;
    salida.push({ fecha, valor });
  }
  return salida;
}

export interface VolatilidadContrato {
  numero: string;
  /** Volatilidad anual del periodo (0,052 = 5,2 %); null sin datos suficientes */
  volatilidad: number | null;
  /** Saldo al final del periodo, para pesar el «sin diversificar»; null sin saldo */
  saldo: number | null;
  /** El perfil declarado tal cual lo trae Contigo; null si no lo trae */
  declarado: string | null;
  /** Ese perfil llevado a una banda; null si no se reconoce */
  perfilDeclarado: PerfilRiesgo | null;
  /** La banda en que cae la volatilidad; null sin volatilidad */
  banda: BandaPerfil | null;
  /** true si la banda coincide con el perfil declarado; null si falta alguno de los dos */
  coincide: boolean | null;
}

export interface VolatilidadCliente {
  contratos: VolatilidadContrato[];
  /** Todos los contratos juntos; null con un solo contrato o sin saldos */
  total: {
    volatilidad: number;
    banda: BandaPerfil;
    /** El promedio de las volatilidades de cada contrato pesado por saldo: lo que sería sin diversificar entre contratos */
    sinDiversificar: number | null;
  } | null;
}

/** Volatilidad de cada contrato, su banda frente al perfil declarado y la de todos los contratos juntos */
export function volatilidadCliente(
  contratos: readonly SerieContratoSaldo[],
  perfilDe: (numero: string) => string | null | undefined,
): VolatilidadCliente {
  const lista: VolatilidadContrato[] = contratos.map((c) => {
    const volatilidad = volatilidadAnual(
      c.puntos.map((p) => ({ fecha: p.fecha, valor: p.indice })),
    );
    const declarado = perfilDe(c.numero) ?? null;
    const perfil = perfilDeclarado(declarado);
    const banda = volatilidad === null ? null : perfilDeVolatilidad(volatilidad);
    return {
      numero: c.numero,
      volatilidad,
      saldo: c.puntos.at(-1)?.saldo ?? null,
      declarado,
      perfilDeclarado: perfil,
      banda,
      coincide: banda && perfil ? banda.perfil === perfil : null,
    };
  });
  const conjunta = serieConjunta(contratos);
  const vTotal = conjunta ? volatilidadAnual(conjunta) : null;
  let sinDiversificar: number | null = null;
  const pesables = lista.filter((c) => c.volatilidad !== null && c.saldo !== null && c.saldo > 0);
  if (pesables.length >= 2) {
    const saldo = pesables.reduce((t, c) => t + (c.saldo ?? 0), 0);
    sinDiversificar =
      pesables.reduce((t, c) => t + (c.volatilidad ?? 0) * (c.saldo ?? 0), 0) / saldo;
  }
  return {
    contratos: lista,
    total:
      vTotal === null
        ? null
        : { volatilidad: vTotal, banda: perfilDeVolatilidad(vTotal), sinDiversificar },
  };
}
