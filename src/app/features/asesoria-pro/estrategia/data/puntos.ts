// Los puntos de cada portafolio de los contratos de Óscar, como los entrega Contigo. La historia de cada
// portafolio de cada contrato se arma una vez: sus unidades salen hacia atrás desde el saldo de hoy (el de los
// contratos del DesignLab) con la unidad del portafolio (data/series.ts) y los aportes y retiros del contrato, así que el
// saldo final de cualquier periodo es exactamente ese y la unidad es la misma de la gráfica histórica. Cada periodo es
// un tramo de esa historia; con varios contratos, cada portafolio va una sola vez con los contratos juntos (así lo
// consolida Contigo) y su TIR sale de los flujos de todos, y su marca de venta es la que traen todos los contratos.
import {
  MovimientoPortafolio,
  PeriodoId,
  PortafolioContigo,
  PuntoSerie,
  PuntosContigo,
} from '../interfaces/contigo';
import { marcaConsolidada } from '../logica/estrategia/valorados-a-mercado';
import { redondear } from './azar';
import {
  ULTIMO_DIA_HABIL,
  calendarioHistoria,
  indiceDesde,
  indiceHasta,
  sumarMeses,
  ventanaDe,
} from './calendario';
import { portafolioDe } from './catalogo.mock';
import { ContratoEstrategia, contratoEstrategia } from './contratos-estrategia.mock';
import { SerieFondo, serieFondo, valorEnIndice } from './series';
import { FlujoTir, tirAnual } from './tir';

interface HistoriaPosicion {
  contrato: ContratoEstrategia;
  fondo: string;
  nombre: string;
  serie: SerieFondo;
  /** Índice del calendario de la primera compra */
  inicio: number;
  /** Unidades al cierre de cada día desde `inicio` */
  unidades: Float64Array;
  /** Aporte (+) o retiro (−) en pesos por índice del calendario, después de la primera compra */
  flujos: ReadonlyMap<number, number>;
  /** La marca de venta de Contigo de hoy (null: sin marca) */
  disponible: boolean | null;
}

/**
 * Reparte un monto en pesos enteros según unos pesos, sin que se pierda ni sobre un peso: lo que queda del redondeo va
 * a las partes con más decimales (así lo que compró cada portafolio suma el aporte del contrato).
 */
export function repartir(monto: number, pesos: readonly number[]): number[] {
  const total = pesos.reduce((s, x) => s + x, 0);
  if (!(total > 0)) return pesos.map(() => 0);
  const signo = monto < 0 ? -1 : 1;
  const abs = Math.abs(Math.round(monto));
  const exactas = pesos.map((x) => (abs * x) / total);
  const partes = exactas.map(Math.floor);
  let falta = abs - partes.reduce((s, x) => s + x, 0);
  const orden = exactas
    .map((x, i) => ({ i, resto: x - Math.floor(x) }))
    .sort((a, b) => b.resto - a.resto || a.i - b.i);
  for (const { i } of orden) {
    if (falta <= 0) break;
    partes[i]! += 1;
    falta -= 1;
  }
  return partes.map((x) => signo * x);
}

/** Cuánto del flujo del contrato le toca a cada portafolio que ya tenía: su peso en el saldo de hoy */
function flujosCrudos(c: ContratoEstrategia, fondo: string, inicio: number): Map<number, number> {
  const ultimo = calendarioHistoria().length - 1;
  const iniciosDe = new Map(
    c.posiciones.map((x) => [
      x.fondo,
      Math.max(indiceDesde(x.primeraCompra), serieFondo(x.fondo)?.inicio ?? 0),
    ]),
  );
  const crudos = new Map<number, number>();
  const sumar = (fecha: string, monto: number) => {
    const i = indiceDesde(fecha);
    if (i <= inicio || i > ultimo) return;
    const vivos = c.posiciones.filter((x) => (iniciosDe.get(x.fondo) ?? Infinity) < i);
    const k = vivos.findIndex((x) => x.fondo === fondo);
    if (k < 0) return;
    const parte = repartir(
      monto,
      vivos.map((x) => x.saldo),
    )[k];
    if (parte) crudos.set(i, (crudos.get(i) ?? 0) + parte);
  };
  for (const m of c.movimientos) sumar(m.fecha, m.monto);
  if (c.programado) {
    const { monto, dia, desde } = c.programado;
    const base = `${desde.slice(0, 8)}${String(dia).padStart(2, '0')}`;
    for (let k = 0; ; k++) {
      const fecha = sumarMeses(base, k);
      if (fecha > ULTIMO_DIA_HABIL) break;
      sumar(fecha, monto);
    }
  }
  return crudos;
}

/** Unidades de cada día, hacia atrás desde el saldo de hoy; los aportes se achican si no dejan una compra inicial */
function unidadesDe(
  serie: SerieFondo,
  inicio: number,
  saldoHoy: number,
  crudos: ReadonlyMap<number, number>,
): { unidades: Float64Array; flujos: Map<number, number> } {
  const ultimo = calendarioHistoria().length - 1;
  const finales = saldoHoy / (valorEnIndice(serie, ultimo) ?? 1);
  let escala = 1;
  for (let intento = 0; ; intento++) {
    const flujos = new Map<number, number>();
    for (const [i, m] of crudos) flujos.set(i, m > 0 ? Math.round(m * escala) : m);
    const unidades = new Float64Array(ultimo - inicio + 1);
    unidades[unidades.length - 1] = finales;
    for (let i = ultimo; i > inicio; i--) {
      const flujo = flujos.get(i) ?? 0;
      unidades[i - 1 - inicio] = unidades[i - inicio] - flujo / (valorEnIndice(serie, i) ?? 1);
    }
    const minimo = unidades.reduce((m, u) => Math.min(m, u), Infinity);
    if ((unidades[0] >= 0.15 * finales && minimo >= 0.05 * finales) || intento >= 40)
      return { unidades, flujos };
    escala *= 0.8;
  }
}

const historias = new Map<string, HistoriaPosicion | null>();

function historiaDe(c: ContratoEstrategia, fondo: string): HistoriaPosicion | null {
  const clave = `${c.numero}:${fondo}`;
  if (historias.has(clave)) return historias.get(clave) ?? null;
  const pos = c.posiciones.find((x) => x.fondo === fondo);
  const serie = serieFondo(fondo);
  const p = portafolioDe(fondo);
  let h: HistoriaPosicion | null = null;
  if (pos && serie && p) {
    const inicio = Math.max(indiceDesde(pos.primeraCompra), serie.inicio);
    const { unidades, flujos } = unidadesDe(
      serie,
      inicio,
      pos.saldo,
      flujosCrudos(c, fondo, inicio),
    );
    h = {
      contrato: c,
      fondo,
      nombre: p.nombre,
      serie,
      inicio,
      unidades,
      flujos,
      disponible: pos.disponible ?? null,
    };
  }
  historias.set(clave, h);
  return h;
}

interface Tramo {
  portafolio: PortafolioContigo;
  primerDia: number;
  flujosTir: FlujoTir[];
  /** El contrato de la historia */
  contrato: string;
}

/** El tramo de una historia entre dos índices del calendario (null si el portafolio no tiene días ahí) */
function tramoDe(h: HistoriaPosicion, desde: number | null, hasta: number): Tramo | null {
  const calendario = calendarioHistoria();
  const a = desde === null ? h.inicio : Math.max(h.inicio, desde);
  if (hasta < a) return null;
  const base = valorEnIndice(h.serie, a) ?? 1;
  const serie: PuntoSerie[] = [];
  for (let i = a; i <= hasta; i++) {
    const v = valorEnIndice(h.serie, i) ?? 0;
    serie.push({
      fecha: calendario[i],
      valorUnidad: redondear(v, 6),
      valorUnidadNormalizado: redondear((100 * v) / base, 6),
      saldo: Math.round(h.unidades[i - h.inicio] * v),
    });
  }
  let aportes = 0;
  let retiros = 0;
  const flujosTir: FlujoTir[] = [];
  const movimientos: MovimientoPortafolio[] = [];
  for (const [i, m] of h.flujos) {
    if (i <= a || i > hasta) continue;
    if (m > 0) aportes += m;
    else retiros -= m;
    flujosTir.push({ fecha: calendario[i], monto: -m });
    movimientos.push(movimientoDe(h, i, m));
  }
  movimientos.sort((x, y) => x.fecha.localeCompare(y.fecha));
  const saldoInicial = serie[0].saldo ?? 0;
  const saldoFinal = serie[serie.length - 1].saldo ?? 0;
  flujosTir.push({ fecha: calendario[a], monto: -saldoInicial });
  flujosTir.push({ fecha: calendario[hasta], monto: saldoFinal });
  return {
    primerDia: a,
    flujosTir,
    contrato: h.contrato.numero,
    portafolio: {
      id: h.fondo,
      nombre: h.nombre,
      producto: h.contrato.producto,
      serie,
      saldoInicial,
      saldoFinal,
      aportes,
      retiros,
      ganancia: saldoFinal - saldoInicial - aportes + retiros,
      tirPct: tirAnual(flujosTir),
      primeraCompra: calendario[h.inicio],
      fechaCorte: calendario[hasta],
      movimientos,
      disponible: h.disponible,
    },
  };
}

/** El aporte (+) o retiro (−) de un día de la historia, con las unidades al valor de unidad de ese día */
function movimientoDe(h: HistoriaPosicion, i: number, monto: number): MovimientoPortafolio {
  const v = valorEnIndice(h.serie, i) ?? null;
  const pesos = Math.abs(monto);
  return {
    fecha: calendarioHistoria()[i],
    tipo: monto > 0 ? 'aporte' : 'retiro',
    monto: pesos,
    valorUnidad: v === null ? null : redondear(v, 2),
    unidades: v ? redondear(pesos / v, 6) : null,
    contrato: h.contrato.numero,
  };
}

/** Un portafolio en varios contratos: la unidad es la misma, los saldos y los montos se suman día a día */
function consolidar(grupo: readonly Tramo[]): PortafolioContigo {
  const [primero] = grupo;
  if (grupo.length === 1) return primero.portafolio;
  const a = Math.min(...grupo.map((t) => t.primerDia));
  const porFecha = new Map<string, number>();
  for (const t of grupo)
    for (const p of t.portafolio.serie)
      porFecha.set(p.fecha, (porFecha.get(p.fecha) ?? 0) + (p.saldo ?? 0));
  const base = grupo.find((t) => t.primerDia === a)?.portafolio.serie[0]?.valorUnidad ?? 1;
  const conUnidad = new Map(
    grupo.flatMap((t) => t.portafolio.serie.map((p) => [p.fecha, p.valorUnidad ?? 0])),
  );
  const serie: PuntoSerie[] = [...porFecha.keys()].sort().map((fecha) => {
    const v = conUnidad.get(fecha) ?? 0;
    return {
      fecha,
      valorUnidad: v,
      valorUnidadNormalizado: redondear((100 * v) / base, 6),
      saldo: porFecha.get(fecha) ?? 0,
    };
  });
  const suma = (f: (p: PortafolioContigo) => number | null) =>
    grupo.reduce((s, t) => s + (f(t.portafolio) ?? 0), 0);
  // Lo que entra después del primer día (un contrato que compró el portafolio dentro del periodo) es un aporte
  const compras = grupo.filter((t) => t.primerDia > a);
  const tardios = compras.reduce((s, t) => s + (t.portafolio.saldoInicial ?? 0), 0);
  const movimientos = [
    ...grupo.flatMap((t) => t.portafolio.movimientos ?? []),
    ...compras.flatMap((t): MovimientoPortafolio[] => {
      const p = t.portafolio.serie[0];
      const monto = t.portafolio.saldoInicial ?? 0;
      if (!p || !(monto > 0)) return [];
      const v = p.valorUnidad;
      return [
        {
          fecha: p.fecha,
          tipo: 'aporte',
          monto,
          valorUnidad: v === null ? null : redondear(v, 2),
          unidades: v ? redondear(monto / v, 6) : null,
          contrato: t.contrato,
        },
      ];
    }),
  ].sort((x, y) => x.fecha.localeCompare(y.fecha));
  return {
    ...primero.portafolio,
    serie,
    saldoInicial: serie[0]?.saldo ?? null,
    saldoFinal: serie[serie.length - 1]?.saldo ?? null,
    aportes: suma((p) => p.aportes) + tardios,
    retiros: suma((p) => p.retiros),
    ganancia: suma((p) => p.ganancia),
    tirPct: tirAnual(grupo.flatMap((t) => t.flujosTir)),
    primeraCompra: grupo.map((t) => t.portafolio.primeraCompra ?? '').sort()[0] || null,
    movimientos,
    // La marca de hoy entre contratos, con la regla de Contigo: la que traen todos los que la traen
    disponible: marcaConsolidada(grupo.map((t) => t.portafolio.disponible)),
  };
}

/**
 * Los puntos de los contratos pedidos en un periodo: la serie diaria (días hábiles) de cada portafolio con su
 * saldo inicial y final, aportes, retiros, ganancia y TIR. Con varios contratos, un portafolio por id (consolidado).
 */
export function puntosFicticios(periodo: PeriodoId, contratos: string[]): PuntosContigo {
  const { desde, hasta } = ventanaDe(periodo);
  const base = { periodo, desde, hasta };
  const fin = indiceHasta(hasta < ULTIMO_DIA_HABIL ? hasta : ULTIMO_DIA_HABIL);
  const inicio = desde === null ? null : indiceDesde(desde);
  const tramos = contratos.flatMap((n) => {
    const c = contratoEstrategia(n);
    if (!c) return [];
    return c.posiciones.flatMap((pos) => {
      const h = historiaDe(c, pos.fondo);
      const t = h ? tramoDe(h, inicio, fin) : null;
      return t ? [t] : [];
    });
  });
  if (!tramos.length) return { ...base, portafolios: { estado: 'sin-datos', motivo: 'vacio' } };
  const grupos = new Map<string, Tramo[]>();
  for (const t of tramos) grupos.set(t.portafolio.id, [...(grupos.get(t.portafolio.id) ?? []), t]);
  const datos =
    contratos.length > 1 ? [...grupos.values()].map(consolidar) : tramos.map((t) => t.portafolio);
  return { ...base, portafolios: { estado: 'ok', datos } };
}
