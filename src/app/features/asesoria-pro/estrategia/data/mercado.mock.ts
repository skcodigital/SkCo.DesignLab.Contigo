// Comparar y la barra de mercados: el catálogo de comparables (indicadores, mercados, CDT y mezclas Invested) y la
// serie diaria de cada uno en un rango. Los mercados traen además su variación a 30, 90, 180 y 365 días y su último
// dato, como la barra de mercados de Monitor; el petróleo solo trae eso, sin serie. Todo sale de las definiciones de
// `indicadores.mock.ts` y de los mismos factores de los portafolios, así que el S&P 500 cae el día que caen las acciones
// de EE. UU. de Óscar. Se genera una vez y se memoriza.
import { CatalogoComparables, Comparable, SerieComparable } from '../interfaces/contigo';
import { Seccion } from '../interfaces/seccion';
import { aleatorio, normalDe, redondear, semilla } from './azar';
import {
  ULTIMO_DIA_HABIL,
  calendarioHistoria,
  indiceDesde,
  indiceHasta,
  sumarDias,
  sumarMeses,
} from './calendario';
import { FACTORES, choquesFactores } from './factores';
import { DefinicionIndicador, INDICADORES, ListaComparable } from './indicadores.mock';
import { MEZCLAS_INVESTED, serieMezcla } from './mezclas';
import { SerieFondo, valorEnIndice } from './series';

const POR_ID = new Map(INDICADORES.map((d) => [d.id, d]));

/** Suma a `x` la corrección lineal (por tramos) que lo hace pasar por las anclas */
function anclar(x: Float64Array, anclas: readonly (readonly [number, number])[]): void {
  const n = x.length;
  const p = anclas
    .map(([k, v]) => ({ k: Math.min(n - 1, Math.max(0, k)), d: 0, v }))
    .sort((a, b) => a.k - b.k);
  for (const a of p) a.d = a.v - x[a.k];
  let j = 0;
  for (let i = 0; i < n; i++) {
    while (j < p.length - 2 && i >= p[j + 1].k) j++;
    const a = p[j];
    const b = p[Math.min(j + 1, p.length - 1)];
    const t = b.k > a.k ? Math.min(1, Math.max(0, (i - a.k) / (b.k - a.k))) : 0;
    x[i] += a.d + t * (b.d - a.d);
  }
}

const memoria = new Map<string, Float64Array>();

function generar(d: DefinicionIndicador): Float64Array {
  const n = calendarioHistoria().length;
  const z = normalDe(aleatorio(semilla(`indicador:${d.id}`)));
  const indices = d.anclas.map(([f, v]) => [indiceHasta(f), v] as const);
  const x = new Float64Array(n);
  if (d.forma === 'indexada') {
    // Crece cada día hábil con la tasa anual de la base (la UVR con el IPC) y termina en su ancla
    const base = d.base ? caminoDe(d.base) : new Float64Array(n);
    for (let i = 1; i < n; i++) x[i] = x[i - 1] + Math.log(1 + base[i] / 100) / 252;
    const fin = x[n - 1];
    const valorFin = d.anclas[d.anclas.length - 1][1];
    return x.map((l) => valorFin * Math.exp(l - fin));
  }
  if (d.forma === 'precio') {
    const choques = choquesFactores();
    const propia = d.propia * Math.sqrt(1 / 252);
    for (let i = 1; i < n; i++) {
      let r = propia * z();
      for (const f of FACTORES) {
        const carga = d.cargas?.[f];
        if (carga) r += carga * choques[f][i];
      }
      x[i] = x[i - 1] + r;
    }
    anclar(
      x,
      indices.map(([k, v]) => [k, Math.log(v)]),
    );
    const propio = x.map(Math.exp);
    const base = d.base ? caminoDe(d.base) : null;
    return base ? propio.map((v, i) => v * base[i]) : propio;
  }
  // Tasa: un ruido que vuelve despacio a cero, encima del camino de las anclas
  let e = 0;
  for (let i = 1; i < n; i++) {
    e = 0.995 * e + d.propia * z();
    x[i] = e;
  }
  anclar(x, indices);
  const base = d.base ? caminoDe(d.base) : null;
  return x.map((v, i) => Math.max(0.05, v + (base ? base[i] : 0)));
}

/** El valor diario de un indicador en todo el calendario de la historia */
function caminoDe(id: string): Float64Array {
  const d = POR_ID.get(id);
  if (!d) return new Float64Array(calendarioHistoria().length);
  let x = memoria.get(id);
  if (!x) {
    x = generar(d);
    memoria.set(id, x);
  }
  return x;
}

/** La serie de un comparable (indicador, mercado, CDT o mezcla), null si no está */
function serieDe(id: string): { serie: SerieFondo; decimales: number } | null {
  if (/^mez:/i.test(id)) {
    const s = serieMezcla(id);
    return s ? { serie: s, decimales: 4 } : null;
  }
  const d = POR_ID.get(id);
  return d ? { serie: { inicio: 0, valores: caminoDe(id) }, decimales: d.decimales } : null;
}

/** Variación (fracción) del valor entre `fecha` y el último día hábil */
function cambioDesde(s: SerieFondo, fecha: string): number | null {
  const v0 = valorEnIndice(s, indiceHasta(fecha));
  const v1 = valorEnIndice(s, indiceHasta(ULTIMO_DIA_HABIL));
  return v0 && v1 ? v1 / v0 - 1 : null;
}

function ultimoDe(d: DefinicionIndicador): Comparable['ultimo'] {
  const s: SerieFondo = { inicio: 0, valores: caminoDe(d.id) };
  const mensual = cambioDesde(s, sumarMeses(ULTIMO_DIA_HABIL, -1));
  const anual = cambioDesde(s, sumarMeses(ULTIMO_DIA_HABIL, -12));
  return {
    fecha: ULTIMO_DIA_HABIL,
    valor: redondear(s.valores[s.valores.length - 1], d.decimales),
    variacionMensual: mensual === null ? null : redondear(mensual * 100, 2),
    variacionAnual: anual === null ? null : redondear(anual * 100, 2),
  };
}

const comparable = (d: DefinicionIndicador): Comparable => ({
  id: d.id,
  grupo: d.grupo,
  nombre: d.nombre,
  naturaleza: d.naturaleza,
  ultimo: d.lista === 'mercados' ? ultimoDe(d) : null,
});

const lista = (l: ListaComparable): Seccion<Comparable[]> => ({
  estado: 'ok',
  datos: INDICADORES.filter((d) => d.lista === l).map(comparable),
});

export function comparablesFicticios(): CatalogoComparables {
  return {
    indicadores: lista('indicadores'),
    mercados: lista('mercados'),
    cdts: lista('cdts'),
    mezclas: {
      estado: 'ok',
      datos: MEZCLAS_INVESTED.map((m) => ({
        id: `mez:${m.id}`,
        grupo: 'mezcla',
        nombre: m.nombre,
        naturaleza: 'precio',
        ultimo: null,
      })),
    },
  };
}

/** Variación a 30, 90, 180 y 365 días hasta el último día hábil, con su efectiva anual (fracción) */
function periodosDe(s: SerieFondo): SerieComparable['periodos'] {
  return [30, 90, 180, 365].flatMap((dias) => {
    const cambio = cambioDesde(s, sumarDias(ULTIMO_DIA_HABIL, -dias));
    return cambio === null
      ? []
      : [
          {
            dias,
            cambio: redondear(cambio, 6),
            ea: redondear((1 + cambio) ** (365 / dias) - 1, 6),
          },
        ];
  });
}

/** La serie diaria de un comparable entre dos fechas (días hábiles, hasta el último con dato) */
export function compararFicticio(
  id: string,
  desde: string,
  hasta: string,
): Seccion<SerieComparable> {
  const catalogo = comparablesFicticios();
  const c = [catalogo.indicadores, catalogo.mercados, catalogo.cdts, catalogo.mezclas]
    .flatMap((x) => (x?.estado === 'ok' ? x.datos : []))
    .find((x) => x.id === id);
  const s = serieDe(id);
  if (!c || !s) return { estado: 'sin-datos', aviso: 'El DesignLab no simula esta comparación.' };
  const d = POR_ID.get(id);
  const calendario = calendarioHistoria();
  const puntos: SerieComparable['puntos'] = [];
  if (!d?.sinSerie) {
    const a = Math.max(s.serie.inicio, indiceDesde(desde));
    const b = indiceHasta(hasta < ULTIMO_DIA_HABIL ? hasta : ULTIMO_DIA_HABIL);
    for (let i = a; i <= b; i++) {
      const v = valorEnIndice(s.serie, i);
      if (v !== null) puntos.push({ fecha: calendario[i], valor: redondear(v, s.decimales) });
    }
    if (!puntos.length) return { estado: 'sin-datos', motivo: 'vacio' };
  }
  return {
    estado: 'ok',
    datos: {
      id,
      nombre: c.nombre,
      naturaleza: c.naturaleza,
      puntos,
      ...(d?.lista === 'mercados' ? { periodos: periodosDe(s.serie) } : {}),
    },
  };
}
