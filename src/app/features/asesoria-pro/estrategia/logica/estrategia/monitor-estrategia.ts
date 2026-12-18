// El monitor de la estrategia en «Armar estrategia» (14 de diciembre de 2026): como la gráfica de portafolios del Monitor
// del cliente, pero mientras se arma la distribución. Una línea por portafolio (por defecto, los que tiene hoy; los que se
// agregan aparecen al momento) y dos líneas que resumen: la estrategia actual y la nueva, simuladas con rebalanceo
// mensual. Todas en base 100 desde el mismo día, con su tabla de desempeño del periodo. Es una simulación con datos
// pasados para la conversación, no una proyección ni una recomendación. Lógica pura, sin I/O.
import { colorPortafolio, type SerieGrafica } from './grafica-desempeno';
import type { LineaPesos, MetricasHistorico } from './historico';
import type { DatosHistoricos } from './historicos';
import type { Pesos } from './propuesta';
import { perfilNormalizado, type PerfilNormalizado } from './referencia-invested';
import { valoradoSegunContigo } from './valorados-a-mercado';

export const ID_ACTUAL = 'ESTRATEGIA_ACTUAL';
export const ID_NUEVA = 'ESTRATEGIA_NUEVA';
export const NOMBRE_ACTUAL = 'Estrategia actual';
export const NOMBRE_NUEVA = 'Estrategia nueva';

export const TITULO_MONITOR = 'Monitor de la estrategia';
export const AYUDA_MONITOR =
  'Arranca con los portafolios de hoy. Agrega o quita portafolios y escribe sus porcentajes: la gráfica y la tabla comparan al momento la estrategia nueva con la actual.';
export const AYUDA_PORCENTAJES =
  'Estrategia: escribe un porcentaje al lado de un portafolio y el resto se reparte entre los demás hasta completar el 100 %.';
export const TITULO_GRAFICA_MONITOR = 'Valor en base 100';
export const NOTA_MONITOR =
  'Simulación con valores de unidad pasados y rebalanceo mensual a los mismos porcentajes; todas las líneas parten de 100 el mismo día. No incluye costos de traslado, retenciones ni impuestos. La rentabilidad pasada no garantiza rentabilidades futuras.';

/** Título de la etiqueta «Cerrado» de un portafolio de la lista que no se ajusta ni se quita */
export const TITULO_CERRADO = 'Cerrado hasta su vencimiento: no se puede ajustar ni quitar';
/** Contigo lo marca sin venta y el nombre no dice de qué tipo es */
export const TITULO_CERRADO_SIN_VENTA = 'Contigo no permite venderlo hoy: no se puede ajustar ni quitar';

/**
 * Los portafolios de la lista que no se ajustan ni se quitan, con el título de su etiqueta: lo que el cliente tiene,
 * con la marca de venta de Contigo de sus contratos (`marcas`, id en mayúsculas: marcasVentaPorPortafolio) y, sin
 * ella, por el nombre (CAT, Inmobiliario CPA, Renta Fija 2030…; la misma regla de esCerrado)
 */
export function cerradosMonitor(
  ids: readonly string[],
  nombres: (id: string) => string,
  marcas: ReadonlyMap<string, boolean | null>,
): ReadonlyMap<string, string> {
  return new Map(
    ids.flatMap((id): [string, string][] => {
      const v = valoradoSegunContigo({
        name: nombres(id),
        disponible: marcas.get(id.toUpperCase()) ?? null,
      });
      return v ? [[id, v.tipo === 'sin-venta' ? TITULO_CERRADO_SIN_VENTA : TITULO_CERRADO]] : [];
    }),
  );
}

export type TipoFilaMonitor = 'actual' | 'nueva' | 'portafolio';

export interface FilaMonitor {
  id: string;
  nombre: string;
  tipo: TipoFilaMonitor;
  color: string;
  punteada?: boolean;
  destacada?: boolean;
  /** Peso en la estrategia actual y en la nueva (fracción); null en las filas de estrategia */
  pesoHoy: number | null;
  pesoNueva: number | null;
  /** Está en la nueva y no en la de hoy */
  entra: boolean;
  /** Está en la de hoy y no en la nueva */
  sale: boolean;
  metricas: MetricasHistorico | null;
}

const conPeso = (p: Pesos) =>
  Object.entries(p)
    .filter(([, v]) => v > 0)
    .map(([id, v]) => [id.toUpperCase(), v] as const);

/** Pesos llevados a fracción del total (aunque no sumen 100) */
export function fracciones(p: Pesos): Record<string, number> {
  const xs = conPeso(p);
  const total = xs.reduce((t, [, v]) => t + v, 0);
  return Object.fromEntries(xs.map(([id, v]) => [id, total > 0 ? v / total : 0]));
}

/**
 * Los portafolios del monitor en orden fijo, para que cada uno conserve su color: primero los de hoy (de mayor a menor
 * peso) y después los que entran, en el orden en que se agregaron.
 */
export function idsMonitor(hoy: Pesos, nueva: Pesos): string[] {
  const deHoy = conPeso(hoy)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
  // Los de la nueva entran aunque estén en 0 %: se agregaron para compararlos
  const nuevos = Object.keys(nueva)
    .map((id) => id.toUpperCase())
    .filter((id) => !deHoy.includes(id));
  return [...deHoy, ...nuevos];
}

/** Lo que se simula: las dos estrategias (la nueva solo si tiene pesos) y cada portafolio solo, al 100 % */
export function lineasMonitor(hoy: Pesos, nueva: Pesos, ids: readonly string[]): LineaPesos[] {
  return [
    ...(conPeso(hoy).length ? [{ id: ID_ACTUAL, pesos: hoy }] : []),
    ...(conPeso(nueva).length ? [{ id: ID_NUEVA, pesos: nueva }] : []),
    ...ids.map((id) => ({ id, pesos: { [id]: 100 } })),
  ];
}

/** Las filas de la tabla: las dos estrategias arriba y luego cada portafolio con su color de la gráfica */
export function filasMonitor(
  hoy: Pesos,
  nueva: Pesos,
  ids: readonly string[],
  h: DatosHistoricos | null,
  nombres: (id: string) => string,
): FilaMonitor[] {
  const fh = fracciones(hoy);
  const fn = fracciones(nueva);
  const hayNueva = Object.keys(fn).length > 0;
  const m = (id: string) => h?.metricas[id] ?? null;
  const resumen: FilaMonitor[] = [
    ...(Object.keys(fh).length
      ? [
          {
            id: ID_ACTUAL,
            nombre: NOMBRE_ACTUAL,
            tipo: 'actual' as const,
            color: 'var(--muted-foreground)',
            punteada: true,
            pesoHoy: null,
            pesoNueva: null,
            entra: false,
            sale: false,
            metricas: m(ID_ACTUAL),
          },
        ]
      : []),
    ...(hayNueva
      ? [
          {
            id: ID_NUEVA,
            nombre: NOMBRE_NUEVA,
            tipo: 'nueva' as const,
            color: 'var(--primary)',
            destacada: true,
            pesoHoy: null,
            pesoNueva: null,
            entra: false,
            sale: false,
            metricas: m(ID_NUEVA),
          },
        ]
      : []),
  ];
  return [
    ...resumen,
    ...ids.map(
      (id, i): FilaMonitor => ({
        id,
        nombre: nombres(id),
        tipo: 'portafolio',
        color: colorPortafolio(i),
        pesoHoy: fh[id] ?? 0,
        pesoNueva: hayNueva ? (fn[id] ?? 0) : null,
        entra: hayNueva && !fh[id] && !!fn[id],
        sale: hayNueva && !!fh[id] && !fn[id],
        metricas: m(id),
      }),
    ),
  ];
}

/** Las series de la gráfica, alineadas al mismo inicio en base 100; las filas sin serie no se dibujan */
export function seriesMonitor(
  filas: readonly FilaMonitor[],
  h: DatosHistoricos | null,
): SerieGrafica[] {
  const por = h?.alineados?.porLinea ?? {};
  return filas.flatMap((f) => {
    const serie = por[f.id];
    return serie?.length
      ? [
          {
            id: f.id,
            nombre: f.nombre,
            serie,
            color: f.color,
            punteada: f.punteada,
            destacada: f.destacada,
          },
        ]
      : [];
  });
}

// --- Porcentajes ---

/** Enteros que suman `total`, proporcionales a `pesos` (mayor residuo); sin pesos, partes iguales */
export function repartir(ids: readonly string[], pesos: Readonly<Record<string, number>>, total: number): Pesos {
  if (!ids.length) return {};
  const base = ids.map((id) => Math.max(0, pesos[id] ?? 0));
  const suma = base.reduce((a, b) => a + b, 0);
  const crudos = base.map((v) => (suma > 0 ? (v / suma) * total : total / ids.length));
  const enteros = crudos.map(Math.floor);
  let falta = Math.round(total) - enteros.reduce((a, b) => a + b, 0);
  const orden = crudos.map((c, i) => ({ i, r: c - Math.floor(c) })).sort((a, b) => b.r - a.r);
  for (const { i } of orden) {
    if (falta <= 0) break;
    enteros[i]!++;
    falta--;
  }
  return Object.fromEntries(ids.map((id, i) => [id, enteros[i]!]));
}

/**
 * Un porcentaje escrito: ese portafolio queda en `v` y el resto se reparte entre los demás, en proporción. Los fijos
 * (cerrados hasta su vencimiento) conservan su porcentaje y no reciben del reparto.
 */
export function ponerYRepartir(p: Pesos, id: string, v: number, fijos: ReadonlySet<string> = new Set()): Pesos {
  const fijo = sumaFijos(p, fijos);
  const valor = Math.max(0, Math.min(100 - fijo, Math.round(Number.isFinite(v) ? v : 0)));
  const otros = Object.keys(p).filter((k) => k !== id && !fijos.has(k));
  if (!otros.length) return { ...p, [id]: valor };
  return { ...p, ...repartir(otros, p, 100 - fijo - valor), [id]: valor };
}

/** Lo que suman los fijos de la lista */
export const sumaFijos = (p: Pesos, fijos: ReadonlySet<string>) =>
  Object.entries(p).reduce((a, [k, v]) => a + (fijos.has(k) ? v : 0), 0);

/** Reparte el 100 entre los que no son fijos (en proporción, o por igual si `igual`); los fijos quedan como están */
export function repartirLibres(p: Pesos, fijos: ReadonlySet<string>, igual = false): Pesos {
  const libres = Object.keys(p).filter((k) => !fijos.has(k));
  if (!libres.length) return { ...p };
  return { ...p, ...repartir(libres, igual ? {} : p, 100 - sumaFijos(p, fijos)) };
}

/** La lista con que arranca el editor: la nueva si ya tiene portafolios; si no, la de hoy en enteros que suman 100 */
export function listaInicial(hoy: Pesos, nueva: Pesos): Pesos {
  if (Object.keys(nueva).length) return nueva;
  const ids = idsMonitor(hoy, {});
  return repartir(ids, Object.fromEntries(Object.entries(hoy).map(([k, v]) => [k.toUpperCase(), v])), 100);
}

// --- Periodos ---

/** Los mismos periodos de «¿Cómo le ha ido?» en el paso 2 (3 m, 6 m, YTD, 12 m, 24 m, Inicio), más Personalizado en la vista */
export const PERIODOS_MONITOR = [
  { id: '3m', etiqueta: 'Últimos 3 meses', corta: '3 m', meses: 3 },
  { id: '6m', etiqueta: 'Últimos 6 meses', corta: '6 m', meses: 6 },
  { id: 'ytd', etiqueta: 'Año corrido', corta: 'YTD', meses: null },
  { id: '12m', etiqueta: 'Últimos 12 meses', corta: '12 m', meses: 12 },
  { id: '24m', etiqueta: 'Últimos 24 meses', corta: '24 m', meses: 24 },
  { id: 'inicio', etiqueta: 'Desde el inicio', corta: 'Inicio', meses: null },
] as const;
export type PeriodoMonitor = (typeof PERIODOS_MONITOR)[number]['id'];

/** El primer día que se pide con «Todo»: la simulación arranca cuando todos los portafolios tienen dato */
export const INICIO_TODO = '2000-01-01';

/** Las fechas de un periodo que termina `hoy` (yyyy-mm-dd) */
export function fechasPeriodo(periodo: PeriodoMonitor, hoy: string): { desde: string; hasta: string } {
  const hasta = hoy.slice(0, 10);
  if (periodo === 'ytd') return { desde: `${Number(hasta.slice(0, 4)) - 1}-12-31`, hasta };
  const meses = PERIODOS_MONITOR.find((x) => x.id === periodo)?.meses ?? null;
  if (meses === null) return { desde: INICIO_TODO, hasta };
  const [a, m, d] = hasta.split('-').map(Number) as [number, number, number];
  return { desde: new Date(Date.UTC(a, m - 1 - meses, d)).toISOString().slice(0, 10), hasta };
}

// --- Regla de perfil ---

const NIVEL_PERFIL: Record<PerfilNormalizado, number> = { conservador: 1, moderado: 2, agresivo: 3 };
const NOMBRE_PERFIL: Record<PerfilNormalizado, string> = {
  conservador: 'Conservador',
  moderado: 'Moderado',
  agresivo: 'Mayor riesgo',
};

/**
 * Regla del monitor: solo se agregan portafolios acordes al perfil de inversionista del contrato, es decir, de su mismo
 * nivel de riesgo o menor. Un portafolio sin perfil no se puede comprobar y no se ofrece; sin perfil del cliente, nada.
 */
export function acordeAlPerfil(perfilFondo: string | null, perfilCliente: string | null): boolean {
  const f = perfilNormalizado(perfilFondo);
  const c = perfilNormalizado(perfilCliente);
  return !!f && !!c && NIVEL_PERFIL[f] <= NIVEL_PERFIL[c];
}

/** La regla del selector: todos los portafolios se pueden agregar; los de mayor riesgo que su perfil se marcan */
export function textoReglaPerfil(perfilCliente: string | null): string {
  const c = perfilNormalizado(perfilCliente);
  // Se puede elegir cualquier portafolio Multifund o FIC (16-dic-2026); la regla queda como advertencia
  if (!c) return 'Puedes agregar cualquier portafolio Multifund o FIC. No encontramos el perfil de inversionista del contrato para compararlo.';
  return `Puedes agregar cualquier portafolio Multifund o FIC. Los que están por encima de su perfil ${NOMBRE_PERFIL[c]} se marcan: si los propones, explícale al cliente que se sale de su perfil.`;
}
