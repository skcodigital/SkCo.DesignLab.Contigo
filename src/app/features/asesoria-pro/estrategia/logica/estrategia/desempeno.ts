// «Cómo le fue» de la parte Portafolio (1 de diciembre de 2026): cada portafolio de los contratos marcados en el periodo
// elegido, con las reglas de Monitor. Saldo, aportes, retiros y ganancia de Contigo (los puntos de cada
// contrato); un portafolio que está en varios contratos usa las cifras que Contigo consolida con todos ellos (la misma
// consulta de Monitor), y su TIR solo sale de ahí: nunca se promedia aquí. La serie del valor de unidad es la de Contigo
// (la unidad es la del fondo, igual en todos los contratos) y alimenta la minigráfica. Sin dependencias de la interfaz.
import type { MovimientoPortafolio, PortafolioContigo } from '../../interfaces/contigo';

export interface PuntoUnidad {
  fecha: string;
  valor: number;
}

export interface FilaDesempeno {
  id: string;
  nombre: string;
  producto: string | null;
  /** Los contratos marcados que lo tienen */
  contratos: string[];
  /** Saldo al final del periodo */
  saldo: number;
  aportes: number | null;
  retiros: number | null;
  ganancia: number | null;
  /** TIR del periodo en % EA; null si Contigo no la entregó */
  tirPct: number | null;
  /** Está en varios contratos y la cifra consolidada de Contigo todavía no llega */
  tirPendiente: boolean;
  /** Valor de unidad del periodo (de Contigo) */
  serie: PuntoUnidad[];
  /** Cambio del valor de unidad en el periodo (fracción); null sin dos puntos */
  variacion: number | null;
  /** Valor de la unidad en pesos al final del periodo (el real, no el normalizado); null si Contigo no lo entregó */
  valorUnidad?: number | null;
  /** Los aportes y retiros del periodo en este portafolio (todos los contratos marcados), en orden de fecha */
  movimientos?: MovimientoPortafolio[];
}

/** El último valor de unidad real (en pesos) de la serie de Contigo */
export function ultimoValorUnidad(p: Pick<PortafolioContigo, 'serie'>): number | null {
  for (let i = p.serie.length - 1; i >= 0; i--) {
    const v = p.serie[i].valorUnidad;
    if (v !== null && Number.isFinite(v) && v > 0) return v;
  }
  return null;
}

const suma = (xs: (number | null)[]): number | null => {
  const hay = xs.filter((x): x is number => x !== null);
  return hay.length ? hay.reduce((a, b) => a + b, 0) : null;
};

/** La serie del valor de unidad de un portafolio: la normalizada de Contigo (o la real), sin días vacíos */
export function serieUnidad(p: Pick<PortafolioContigo, 'serie'>): PuntoUnidad[] {
  return p.serie.flatMap((s) => {
    const v = s.valorUnidadNormalizado ?? s.valorUnidad;
    return v !== null && Number.isFinite(v) && v > 0 ? [{ fecha: s.fecha, valor: v }] : [];
  });
}

export function variacionDe(serie: readonly PuntoUnidad[]): number | null {
  const ini = serie[0];
  const fin = serie.at(-1);
  return ini && fin && serie.length > 1 ? fin.valor / ini.valor - 1 : null;
}

/**
 * Las filas de la tabla, de mayor a menor saldo. `porContrato`: lo que Contigo entregó de cada contrato marcado;
 * `consolidado`: los portafolios de todos los marcados juntos (solo hace falta si alguno está en varios contratos);
 * `consolidadoPendiente`: esa consulta sigue en curso. Los portafolios sin saldo al final del periodo no se listan.
 */
export function filasDesempeno(
  porContrato: Readonly<Record<string, readonly PortafolioContigo[] | null | undefined>>,
  contratos: readonly string[],
  consolidado: readonly PortafolioContigo[] | null,
  consolidadoPendiente = false,
): FilaDesempeno[] {
  const grupos = new Map<string, { contrato: string; p: PortafolioContigo }[]>();
  for (const n of contratos)
    for (const p of porContrato[n] ?? []) {
      if (p.saldoFinal === null || p.saldoFinal <= 0) continue;
      grupos.set(p.id, [...(grupos.get(p.id) ?? []), { contrato: n, p }]);
    }
  return [...grupos.entries()]
    .map(([id, grupo]): FilaDesempeno => {
      const [primero] = grupo as [{ contrato: string; p: PortafolioContigo }];
      const varios = grupo.length > 1;
      const cons = varios ? (consolidado?.find((x) => x.id === id) ?? null) : primero.p;
      const serie = serieUnidad(primero.p);
      return {
        id,
        nombre: primero.p.nombre,
        producto: primero.p.producto,
        contratos: grupo.map((x) => x.contrato),
        saldo: cons?.saldoFinal ?? suma(grupo.map((x) => x.p.saldoFinal)) ?? 0,
        aportes: cons?.aportes ?? suma(grupo.map((x) => x.p.aportes)),
        retiros: cons?.retiros ?? suma(grupo.map((x) => x.p.retiros)),
        ganancia: cons?.ganancia ?? suma(grupo.map((x) => x.p.ganancia)),
        tirPct: cons?.tirPct ?? null,
        tirPendiente: varios && cons === null && consolidadoPendiente,
        serie,
        variacion: variacionDe(serie),
        valorUnidad: ultimoValorUnidad(primero.p),
        movimientos: movimientosDe(cons, grupo),
      };
    })
    .sort((a, b) => b.saldo - a.saldo);
}

/** Los movimientos del portafolio: los de la consulta consolidada o, si no llegó, los de cada contrato */
function movimientosDe(
  cons: PortafolioContigo | null,
  grupo: readonly { p: PortafolioContigo }[],
): MovimientoPortafolio[] | undefined {
  if (cons?.movimientos) return cons.movimientos;
  if (!grupo.some((x) => x.p.movimientos)) return undefined;
  return grupo.flatMap((x) => x.p.movimientos ?? []).sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Algún portafolio está en más de un contrato marcado: hace falta la consulta consolidada */
export function hayCompartidos(
  porContrato: Readonly<Record<string, readonly PortafolioContigo[] | null | undefined>>,
  contratos: readonly string[],
): boolean {
  const vistos = new Set<string>();
  for (const n of contratos)
    for (const p of porContrato[n] ?? []) {
      if (p.saldoFinal === null || p.saldoFinal <= 0) continue;
      if (vistos.has(p.id)) return true;
      vistos.add(p.id);
    }
  return false;
}
