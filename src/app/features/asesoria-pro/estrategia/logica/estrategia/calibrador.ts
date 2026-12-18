// «Calibrar» la distribución de Autogestión (validación con asesores de diciembre de 2026: el asesor fija un límite de
// volatilidad y los porcentajes se acomodan). Es una herramienta de configuración, no una recomendación: solo mueve
// los porcentajes de los portafolios que el asesor puso en la lista, lo menos posible, hasta que la volatilidad con
// datos pasados quede dentro del límite. No ordena por rentabilidad ni usa rentabilidades esperadas. La volatilidad
// es la misma de la simulación (historico.ts, rebalanceo mensual con los valores de unidad de la ventana elegida), así
// que lo calibrado cae en la banda que muestra el termómetro. Sin dependencias de la interfaz.
//
// Reglas PROVISIONALES (REGLAS_CALIBRADOR), tomadas del calibrador del asesor experto que validó Monitor y pendientes
// de confirmar con él y con Riesgos; se cambian aquí.
import { BANDAS_PERFIL, type PerfilRiesgo } from '../portafolios/volatilidad';
import { valoradoSegunContigo, type ConMarcaVenta } from './valorados-a-mercado';
import { alinearHistoricos, metricasHistorico, type Punto } from './historico';
import type { Pesos } from './propuesta';

export const REGLAS_CALIBRADOR = {
  /** Lo mínimo que queda en cada portafolio de la lista que se mueve, en % */
  minimo: 3,
  /** Lo máximo en un solo portafolio, en % */
  maximo: 40,
  /** Cuánto queda por dentro del límite (0,001 = 0,1 punto de volatilidad), para que no caiga justo en el borde */
  margen: 0.001,
  /** Puntos que se mueven en cada paso: los porcentajes quedan enteros, como los pone el asesor */
  paso: 1,
} as const;

const MAX_PASOS = 500;

/** Hasta dónde se calibra: la banda de un perfil o una volatilidad máxima que fija el asesor */
export type LimiteCalibrar =
  { tipo: 'perfil'; perfil: PerfilRiesgo } | { tipo: 'maxima'; volatilidad: number };

/** El rango de volatilidad de un límite: null donde no hay borde */
export function rangoDeLimite(l: LimiteCalibrar): { desde: number | null; hasta: number | null } {
  if (l.tipo === 'maxima') return { desde: null, hasta: l.volatilidad };
  const banda = BANDAS_PERFIL.find((b) => b.perfil === l.perfil)!;
  return { desde: banda.desde > 0 ? banda.desde : null, hasta: banda.hasta };
}

/**
 * Un portafolio cerrado hasta su vencimiento (CAT, Inmobiliario CPA, Renta Fija 2030…) no se puede mover. La marca de
 * venta de Contigo manda; sin ella, el nombre (valorados-a-mercado.ts)
 */
export const esCerrado = (p: ConMarcaVenta) => valoradoSegunContigo(p) !== null;

export interface EntradaCalibrar {
  /** Valor de unidad de cada portafolio en la ventana (id en mayúsculas) */
  series: Readonly<Record<string, readonly Punto[]>>;
  /** Lo de hoy: la simulación arranca el día en que las dos líneas tienen dato, y aquí igual */
  hoy: Pesos;
  /** La distribución que arma el asesor (suma 100) */
  propuesta: Pesos;
  /** Los pesos que se simulan con esa distribución (en gestión parcial, lo que queda en el contrato) */
  evaluar: (p: Pesos) => Pesos;
  /** Los que no se mueven (los cerrados y los que el asesor deja fijos) */
  fijos: ReadonlySet<string>;
  limite: LimiteCalibrar;
}

export type ResultadoCalibrar =
  | { estado: 'sin-datos'; sinSerie: string[] }
  | { estado: 'sin-margen'; movibles: number }
  | { estado: 'dentro'; volatilidad: number }
  | {
      estado: 'no-alcanza';
      direccion: 'bajar' | 'subir';
      antes: number;
      /** Lo más cerca del límite que se llega con estos portafolios y estas reglas */
      mejor: number;
    }
  | {
      estado: 'calibrada';
      pesos: Pesos;
      antes: number;
      despues: number;
      /** Puntos porcentuales que cambiaron de portafolio */
      movidos: number;
      /** Las reglas con que se calibró (el máximo sube si los portafolios no alcanzan a sumar 100 con él) */
      minimo: number;
      maximo: number;
    };

/** La volatilidad de una distribución como la calcula la simulación (la del termómetro) */
export function volatilidadSimulada(
  series: Readonly<Record<string, readonly Punto[]>>,
  hoy: Pesos,
  pesos: Pesos,
): { volatilidad: number | null; sinSerie: string[] } {
  const a = alinearHistoricos(series, [
    { id: 'hoy', pesos: hoy },
    { id: 'propuesta', pesos },
  ]);
  return {
    volatilidad: metricasHistorico(a.porLinea['propuesta'] ?? [])?.volatilidad ?? null,
    sinSerie: a.sinSerie,
  };
}

/**
 * La varianza anual aproximada de unos pesos con la covarianza de los rendimientos diarios: sirve para escoger qué
 * mover en cada paso (rápida); lo que se reporta y se verifica es siempre la volatilidad de la simulación.
 */
function modeloVarianza(
  series: Readonly<Record<string, readonly Punto[]>>,
  ids: readonly string[],
) {
  const porId = ids.map((id) =>
    [...(series[id] ?? [])]
      .filter((p) => Number.isFinite(p.valor) && p.valor > 0)
      .sort((a, b) => a.fecha.localeCompare(b.fecha)),
  );
  const inicio =
    porId
      .map((s) => s[0]?.fecha ?? '')
      .sort()
      .at(-1) ?? '';
  const fin = porId.map((s) => s.at(-1)?.fecha ?? '').sort()[0] ?? '';
  const fechas = [...new Set(porId.flatMap((s) => s.map((p) => p.fecha)))]
    .filter((f) => f >= inicio && f <= fin)
    .sort();
  const n = ids.length;
  const cursores = porId.map(() => 0);
  const ultimos = porId.map(() => 0);
  const precios: number[][] = [];
  for (const f of fechas) {
    precios.push(
      porId.map((s, k) => {
        while (cursores[k]! < s.length && s[cursores[k]!]!.fecha <= f) {
          ultimos[k] = s[cursores[k]!]!.valor;
          cursores[k]!++;
        }
        return ultimos[k]!;
      }),
    );
  }
  const rend = precios.slice(1).map((fila, t) => fila.map((v, k) => v / precios[t]![k]! - 1));
  const m = rend.length;
  const medias = Array.from(
    { length: n },
    (_, k) => rend.reduce((t, r) => t + r[k]!, 0) / Math.max(1, m),
  );
  const cov = Array.from({ length: n }, (_, i) =>
    Array.from(
      { length: n },
      (_, j) =>
        rend.reduce((t, r) => t + (r[i]! - medias[i]!) * (r[j]! - medias[j]!), 0) /
        Math.max(1, m - 1),
    ),
  );
  const dias =
    fechas.length > 1 ? (Date.parse(fechas.at(-1)!) - Date.parse(fechas[0]!)) / 86_400_000 : 0;
  const anual = m > 0 && dias > 0 ? 365 / (dias / m) : 0;
  const indice = new Map(ids.map((id, k) => [id, k]));
  return (pesos: Pesos): number => {
    const total = Object.values(pesos).reduce((t, v) => t + Math.max(0, v), 0);
    if (!(total > 0)) return 0;
    const w = new Array<number>(n).fill(0);
    for (const [id, v] of Object.entries(pesos)) {
      const k = indice.get(id.toUpperCase());
      if (k !== undefined) w[k]! += Math.max(0, v) / total;
    }
    let s = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) s += w[i]! * w[j]! * cov[i]![j]!;
    return s * anual;
  };
}

/** Enteros que suman 100: se redondea cada uno y la diferencia va al mayor que se puede mover */
function enteros(p: Pesos, fijos: ReadonlySet<string>): Pesos {
  const r: Pesos = Object.fromEntries(
    Object.entries(p).map(([id, v]) => [id.toUpperCase(), Math.max(0, Math.round(v))]),
  );
  const dif = 100 - Object.values(r).reduce((t, v) => t + v, 0);
  if (dif !== 0) {
    const mayor = Object.keys(r)
      .filter((id) => !fijos.has(id))
      .sort((a, b) => r[b]! - r[a]! || a.localeCompare(b))[0];
    if (mayor) r[mayor] = Math.max(0, r[mayor]! + dif);
  }
  return r;
}

/**
 * Calibra la distribución: con los portafolios que se pueden mover entre el mínimo y el máximo, pasa de a un punto
 * del que más volatilidad aporta al que menos (o al revés si está por debajo de la banda), siempre el cambio que más
 * acerca al límite, hasta que la volatilidad de la simulación queda dentro. Así mueve lo menos posible. Si con esos
 * portafolios no se llega, no cambia nada y dice hasta dónde se llega.
 */
export function calibrar(e: EntradaCalibrar): ResultadoCalibrar {
  const { minimo: MIN, maximo: MAX, margen, paso } = REGLAS_CALIBRADOR;
  const fijos = new Set([...e.fijos].map((x) => x.toUpperCase()));
  const inicial = enteros(e.propuesta, fijos);
  const ids = Object.keys(inicial);
  const actual = volatilidadSimulada(e.series, e.hoy, e.evaluar(inicial));
  if (actual.sinSerie.length || actual.volatilidad === null)
    return { estado: 'sin-datos', sinSerie: actual.sinSerie };
  const antes = actual.volatilidad;
  const { desde, hasta } = rangoDeLimite(e.limite);
  const direccion: 'bajar' | 'subir' | null =
    hasta !== null && antes > hasta ? 'bajar' : desde !== null && antes < desde ? 'subir' : null;
  if (!direccion) return { estado: 'dentro', volatilidad: antes };

  const movibles = ids.filter((id) => !fijos.has(id));
  const libre = 100 - ids.filter((id) => fijos.has(id)).reduce((t, id) => t + inicial[id]!, 0);
  if (movibles.length < 2 || libre <= 0) return { estado: 'sin-margen', movibles: movibles.length };
  // Con pocos portafolios el máximo no alcanza a sumar 100 (o el mínimo se pasa): se ajusta lo justo
  const minimo = Math.min(MIN, Math.floor(libre / movibles.length));
  const maximo = Math.max(MAX, Math.ceil(libre / movibles.length));

  const varianza = modeloVarianza(
    e.series,
    [...new Set([...Object.keys(e.evaluar(inicial)), ...ids])].map((x) => x.toUpperCase()),
  );
  const v = (p: Pesos) => varianza(e.evaluar(p));
  const mejorPara = (cand: Pesos[], base: number) => {
    let mejor: { p: Pesos; v: number } | null = null;
    for (const p of cand) {
      const x = v(p);
      const gana =
        direccion === 'bajar' ? x < (mejor?.v ?? base) - 1e-15 : x > (mejor?.v ?? base) + 1e-15;
      if (gana) mejor = { p, v: x };
    }
    return mejor;
  };
  const mover = (p: Pesos, de: string, a: string): Pesos => ({
    ...p,
    [de]: p[de]! - paso,
    [a]: p[a]! + paso,
  });

  // 1. Las reglas: lo que se pasa del máximo o no llega al mínimo se acomoda hacia el límite
  let p = { ...inicial };
  for (let i = 0; i < MAX_PASOS; i++) {
    const sobra = movibles.find((id) => p[id]! > maximo);
    const falta = movibles.find((id) => p[id]! < minimo);
    if (!sobra && !falta) break;
    const cand = sobra
      ? movibles.filter((a) => a !== sobra && p[a]! + paso <= maximo).map((a) => mover(p, sobra, a))
      : movibles
          .filter((de) => de !== falta && p[de]! - paso >= minimo)
          .map((de) => mover(p, de, falta!));
    if (!cand.length) break;
    // Hacia el límite si se puede; si ningún cambio acerca, el que menos aleja
    const hacia = mejorPara(cand, v(p));
    p =
      hacia?.p ??
      cand.reduce((m, c) => (Math.abs(v(c) - v(p)) < Math.abs(v(m) - v(p)) ? c : m), cand[0]!);
  }

  // 2. De a un punto, el cambio que más acerca al límite, hasta quedar dentro
  const objetivo = direccion === 'bajar' ? hasta! - margen : desde! + margen;
  const dentro = (x: number) => (direccion === 'bajar' ? x <= objetivo : x >= objetivo);
  let exacta = volatilidadSimulada(e.series, e.hoy, e.evaluar(p)).volatilidad ?? antes;
  // El modelo y la simulación no dan idéntico (rebalanceo mensual, días sin dato): se corrige con la proporción entre
  // los dos al empezar, y la simulación se revisa cuando el modelo ya está a menos de 0,3 puntos del límite
  const modelo0 = Math.sqrt(v(p));
  const ajuste = modelo0 > 0 ? exacta / modelo0 : 1;
  const cerca = (x: number) =>
    direccion === 'bajar' ? x <= objetivo + 0.003 : x >= objetivo - 0.003;
  for (let i = 0; i < MAX_PASOS && !dentro(exacta); i++) {
    const cand: Pesos[] = [];
    for (const de of movibles)
      for (const a of movibles)
        if (de !== a && p[de]! - paso >= minimo && p[a]! + paso <= maximo)
          cand.push(mover(p, de, a));
    const siguiente = mejorPara(cand, v(p));
    if (!siguiente) break;
    p = siguiente.p;
    if (cerca(Math.sqrt(siguiente.v) * ajuste))
      exacta = volatilidadSimulada(e.series, e.hoy, e.evaluar(p)).volatilidad ?? exacta;
  }
  exacta = volatilidadSimulada(e.series, e.hoy, e.evaluar(p)).volatilidad ?? exacta;
  if (!dentro(exacta)) return { estado: 'no-alcanza', direccion, antes, mejor: exacta };

  const pesos = { ...p };
  const movidos = ids.reduce((t, id) => t + Math.abs((p[id] ?? 0) - (inicial[id] ?? 0)), 0) / 2;
  return { estado: 'calibrada', pesos, antes, despues: exacta, movidos, minimo, maximo };
}
