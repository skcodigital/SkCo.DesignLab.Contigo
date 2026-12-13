// Datos del journey «Revisión de estrategia de inversión», ya calculados a partir de lo que entrega Contigo (contratos,
// puntos de los portafolios, fichas guardadas y valores de unidad). Es la parte de cálculo de los hooks de Wealth
// Navigator (estrategia/hooks.ts: usePosiciones, useDesempeno, useFichasDe y useSeriesFondos) como funciones puras:
// reciben lo que ya se consultó y devuelven lo mismo que el hook, sin «cargando» ni «error» de la consulta. Lo que no
// llega queda como «no disponible»; las fichas y las cifras siempre vienen con su fecha.
//
// Lo que llega de un contrato se pasa por número: sus puntos; null si la consulta falló sin respuesta; undefined
// (o ausente) si todavía no llega.
import type {
  ContratoContigo,
  FichasCliente,
  PortafolioContigo,
  PuntosContigo,
} from '../../interfaces/contigo';
import type { PosicionCliente } from '../../interfaces/estrategia';
import type { FichaTecnica } from '../../interfaces/ficha-tecnica';
import type { Seccion } from '../../interfaces/seccion';
import { analizarFicha } from '../portafolios/analisis-ficha';
import type { FichaAnalizada } from '../portafolios/composicion-cliente';
import { filasDesempeno, hayCompartidos, type FilaDesempeno } from './desempeno';
import type { Punto } from './historico';
import { posicionesDe } from './posiciones';

/** El periodo del diagnóstico: el saldo, la TIR, los aportes y los retiros de los últimos 12 meses */
export const PERIODO_DIAGNOSTICO = '12m' as const;

/** Los puntos de cada contrato, por número: null si la consulta falló, undefined si todavía no llega */
export type PuntosPorContrato = Readonly<Record<string, PuntosContigo | null | undefined>>;

export interface PosicionesCliente {
  contratos: Seccion<ContratoContigo[]> | null;
  posiciones: PosicionCliente[];
  /** Contratos cuyos portafolios no llegaron */
  sinPuntos: string[];
  /** Fecha de los saldos (yyyy-mm-dd) */
  hasta: string | null;
}

/**
 * Un contrato nuevo, sin movimientos: Contigo respondió bien sin nada, no tiene saldo y se abrió dentro de la ventana
 * (o la ventana es desde el inicio). No tiene posiciones, no le falta nada (estadoContrato de Monitor).
 */
export function sinMovimientos(
  d: PuntosContigo,
  c: Pick<ContratoContigo, 'saldo' | 'desdeApertura'>,
): boolean {
  const s = d.portafolios;
  if (s.estado !== 'sin-datos' || s.motivo !== 'vacio') return false;
  if ((c.saldo ?? 0) > 0) return false;
  const apertura = c.desdeApertura?.apertura ?? null;
  const nuevo = d.periodo === 'inicio' || (!!apertura && !!d.desde && apertura >= d.desde);
  return c.saldo === 0 && nuevo;
}

/**
 * Las posiciones de todos los contratos del cliente en el periodo del diagnóstico (usePosiciones).
 * `contratos`: la lista de contratos de Contigo (null si no llegó); `puntos`: los de PERIODO_DIAGNOSTICO de cada uno.
 */
export function posicionesClienteDe(
  contratos: Seccion<ContratoContigo[]> | null,
  puntos: PuntosPorContrato,
): PosicionesCliente {
  const lista = contratos?.estado === 'ok' ? contratos.datos : [];
  const porContrato: Record<string, PortafolioContigo[] | null> = {};
  const sinPuntos: string[] = [];
  let hasta: string | null = null;
  for (const c of lista) {
    const d = puntos[c.numero];
    if (d?.portafolios.estado === 'ok') {
      porContrato[c.numero] = d.portafolios.datos;
      // La fecha más reciente de los contratos
      if (hasta === null || d.hasta > hasta) hasta = d.hasta;
    } else if (d && sinMovimientos(d, c)) {
      // Un contrato nuevo, sin movimientos: no tiene posiciones, no le falta nada
    } else if (d !== undefined) sinPuntos.push(c.numero);
  }
  return {
    contratos,
    posiciones: posicionesDe(lista, porContrato),
    sinPuntos,
    hasta,
  };
}

export interface DesempenoPortafolios {
  filas: FilaDesempeno[];
  /** Fechas del periodo que entregó Contigo (desde null: desde el inicio) */
  desde: string | null;
  hasta: string | null;
  /** Contratos marcados cuyos portafolios no llegaron en este periodo */
  sinPuntos: string[];
}

const ordenados = (contratos: readonly string[] | null) => [...(contratos ?? [])].sort();

const porContratoDe = (marcados: readonly string[], puntos: PuntosPorContrato) => {
  const r: Record<string, PortafolioContigo[]> = {};
  for (const n of marcados) {
    const d = puntos[n];
    if (d?.portafolios.estado === 'ok') r[n] = d.portafolios.datos;
  }
  return r;
};

/**
 * Los contratos de la consulta consolidada: los marcados con datos, cuando algún portafolio está en varios de ellos
 * (su TIR consolidada solo sale de ahí). null si no hace falta.
 */
export function contratosConsolidado(
  contratos: readonly string[] | null,
  puntos: PuntosPorContrato,
): string[] | null {
  const marcados = ordenados(contratos);
  const porContrato = porContratoDe(marcados, puntos);
  const conDatos = marcados.filter((n) => porContrato[n]);
  return hayCompartidos(porContrato, conDatos) && conDatos.length > 1 ? conDatos : null;
}

/**
 * «Cómo le fue» de los contratos marcados en un periodo (useDesempeno): los puntos de cada contrato y, si un portafolio
 * está en varios, los de todos juntos (`consolidado`, de los contratos que da contratosConsolidado) para su TIR
 * consolidada. `consolidado` undefined: esa consulta todavía no llega (la TIR queda pendiente); null: no llegó.
 */
export function desempenoDe(
  contratos: readonly string[] | null,
  puntos: PuntosPorContrato,
  consolidado?: PuntosContigo | null,
): DesempenoPortafolios {
  const marcados = ordenados(contratos);
  const porContrato = porContratoDe(marcados, puntos);
  const conDatos = marcados.filter((n) => porContrato[n]);
  const compartidos = hayCompartidos(porContrato, conDatos);
  const cons = consolidado?.portafolios.estado === 'ok' ? consolidado.portafolios.datos : null;
  const respuestas = marcados.flatMap((n) => {
    const d = puntos[n];
    return d ? [d] : [];
  });
  const fechas = respuestas.filter((d) => d.portafolios.estado === 'ok');
  // Desde el inicio (sin fecha) si algún contrato arranca ahí; si no, el día más antiguo
  const desdes = fechas.map((d) => d.desde);
  return {
    filas: filasDesempeno(porContrato, conDatos, cons, compartidos && consolidado === undefined),
    desde: desdes.includes(null)
      ? null
      : (desdes.filter((x): x is string => x !== null).sort()[0] ?? null),
    hasta:
      fechas
        .map((d) => d.hasta)
        .sort()
        .at(-1) ?? null,
    sinPuntos: marcados.filter((n) => {
      const d = puntos[n];
      return !porContrato[n] && (d === null || d?.portafolios.estado === 'error');
    }),
  };
}

export interface FichasDe {
  error: string | null;
  /** Ficha guardada de cada portafolio pedido, con su análisis */
  analizadas: Map<string, FichaAnalizada>;
  fichas: Map<string, FichaTecnica & { corte: string }>;
}

/** Los portafolios que se piden: sin repetir, en mayúsculas y en orden */
export const idsPedidos = (ids: readonly string[]) =>
  [...new Set(ids.map((x) => x.toUpperCase()))].sort();

/**
 * Las fichas guardadas de unos portafolios (useFichasDe), por id en mayúsculas. `s` null o undefined: todavía no llegan.
 * Con `ids`, solo las de esos portafolios (la consulta de Wealth Navigator solo trae las que pide).
 */
export function fichasDe(
  s: Seccion<FichasCliente> | null | undefined,
  ids?: readonly string[],
): FichasDe {
  const pedidos = ids ? new Set(idsPedidos(ids)) : null;
  const analizadas = new Map<string, FichaAnalizada>();
  const fichas = new Map<string, FichaTecnica & { corte: string }>();
  if (s?.estado === 'ok')
    for (const f of s.datos.fichas) {
      const id = f.portafolio.toUpperCase();
      if (pedidos && !pedidos.has(id)) continue;
      fichas.set(id, f.ficha);
      analizadas.set(id, {
        corte: f.ficha.corte,
        analisis: analizarFicha(f.ficha),
        informe: f.ficha.tipoDocumento === 'informe_mensual',
      });
    }
  return {
    error:
      s?.estado === 'error'
        ? `${s.mensaje.replace(/\.$/, '')} (${s.servicio ?? 'fichas técnicas guardadas'}).`
        : null,
    analizadas,
    fichas,
  };
}

/**
 * El valor de unidad histórico de unos portafolios (useSeriesFondos): datos de cada fondo, no del cliente, por id en
 * mayúsculas. Solo los pedidos; lo que no llega queda fuera, nunca se rellena. Sin ninguno, «sin datos».
 */
export function seriesFondosDe(
  s: Seccion<Readonly<Record<string, readonly Punto[]>>>,
  ids: readonly string[],
): Seccion<Record<string, Punto[]>> {
  if (s.estado !== 'ok') return s;
  const pedidos = new Set(idsPedidos(ids));
  const datos: Record<string, Punto[]> = {};
  for (const [id, serie] of Object.entries(s.datos))
    if (pedidos.has(id.toUpperCase())) datos[id.toUpperCase()] = [...serie];
  return Object.keys(datos).length
    ? { estado: 'ok', datos }
    : {
        estado: 'sin-datos',
        aviso: 'Contigo no devolvió el valor de unidad de estos portafolios.',
      };
}
