/**
 * En qué está invertido el cliente: reparte el saldo de cada portafolio de los contratos elegidos según la ficha
 * técnica guardada de ese portafolio, o su informe mensual si no tiene ficha (clases de activo, esas clases agrupadas
 * en renta fija, renta variable y demás, calidad crediticia, Colombia y exterior o moneda), y lo suma por contrato y
 * en total, de la parte más grande a la más pequeña. Las partes son las del documento
 * (llevadas al 100 % para repartir el saldo completo); el saldo de los portafolios sin documento guardado, o cuyo
 * documento no trae esa tabla (la moneda solo la traen los informes), queda aparte: nunca se reparte. La vista «Por
 * portafolio» no abre nada: cada portafolio es una parte con todo su saldo, así que no necesita documento.
 * Sin dependencias de la interfaz.
 */
import {
  COLOR_CALIDAD,
  COLOR_FAMILIA,
  COLORES_PORTAFOLIO,
  COLOR_GRUPO_CLASE,
  COLOR_MONEDA,
  COLOR_SIN_FICHA,
  COLOR_ZONA,
  RAYAS_GRUPO,
} from './colores';
import {
  GRUPOS,
  NOMBRE_CALIDAD,
  NOMBRE_MONEDA,
  type AnalisisFicha,
  type CalidadCredito,
  type GrupoClase,
  type Moneda,
} from './analisis-ficha';

export type DimensionComposicion =
  'clase' | 'familia' | 'portafolio' | 'calidad' | 'zona' | 'moneda';

/** Lo que no reporta el informe mensual, por dimensión: «Informe mensual no reporta la zona» */
const NO_REPORTA: Record<DimensionComposicion, string> = {
  clase: 'las clases de activo',
  familia: 'las clases de activo',
  portafolio: 'el portafolio',
  calidad: 'la calificación crediticia',
  zona: 'la zona',
  moneda: 'la moneda',
};

export const DIMENSIONES: { id: DimensionComposicion; etiqueta: string; ayuda: string }[] = [
  // «Por portafolio» primero (y abierta por defecto en «En qué está invertido»)
  {
    id: 'portafolio',
    etiqueta: 'Por portafolio',
    ayuda:
      'El saldo de cada portafolio en los contratos elegidos, sin abrirlo por clase de activo: no necesita ficha técnica. Los seis portafolios más grandes del cliente llevan color propio y los demás van juntos.',
  },
  {
    id: 'clase',
    etiqueta: 'Clase de activo',
    ayuda:
      'Las clases de activo de cada ficha o informe, agrupadas en deuda pública, deuda privada, acciones y demás. La renta fija local de los informes mensuales no separa la deuda pública de la privada.',
  },
  {
    id: 'familia',
    etiqueta: 'Clases agrupadas',
    ayuda:
      'Las mismas clases en grandes grupos: renta fija (deuda pública, deuda privada, renta fija local e internacional), renta variable (acciones de Colombia y del exterior), liquidez, alternativos, bitcoin y criptoactivos, y derivados y otras.',
  },
  {
    id: 'calidad',
    etiqueta: 'Calidad crediticia',
    ayuda:
      'La calificación de las inversiones de cada ficha: Nación, grado de inversión, especulativo o sin calificación. Los informes mensuales no la traen.',
  },
  {
    id: 'zona',
    etiqueta: 'Colombia o exterior',
    ayuda:
      'Local o del exterior según el sector económico de las inversiones de cada ficha o, en los informes mensuales, según el nombre de la clase de activo (sus alternativos y su liquidez no dicen la zona).',
  },
  {
    id: 'moneda',
    etiqueta: 'Moneda',
    ayuda:
      'La moneda de las inversiones sin contar la cobertura cambiaria. Solo la publican los informes mensuales (obligatorias, cesantías y alternativos): las fichas técnicas no la traen.',
  },
];

export interface Categoria {
  id: string;
  nombre: string;
  color: string;
  /** Se dibuja con rayas de estos dos colores en vez de `color` */
  rayas?: readonly [string, string];
}

/** Derivados y otras clases van juntos: en un cliente suelen ser tajadas mínimas */
type GrupoCliente = Exclude<GrupoClase, 'derivados'>;
const grupoCliente = (g: GrupoClase): GrupoCliente => (g === 'derivados' ? 'otros' : g);

export const SIN_FICHA = 'sin-ficha';

/** Las clases agrupadas en grandes grupos: toda la renta fija junta, toda la renta variable junta y lo demás aparte */
type FamiliaCliente =
  'renta-fija' | 'renta-variable' | 'liquidez' | 'alternativos' | 'cripto' | 'otros';
const familiaCliente = (g: GrupoClase): FamiliaCliente =>
  g.startsWith('rf-')
    ? 'renta-fija'
    : g.startsWith('rv-')
      ? 'renta-variable'
      : g === 'liquidez' || g === 'alternativos' || g === 'cripto'
        ? g
        : 'otros';

/** Los portafolios sin color propio en la vista «Por portafolio» */
export const OTROS_PORTAFOLIOS = 'otros-portafolios';
const COLOR_OTROS_PORTAFOLIOS = 'var(--clase-otros)';

const CATEGORIAS: Record<DimensionComposicion, Categoria[]> = {
  clase: GRUPOS.filter((g) => g.id !== 'derivados').map((g) => {
    const rayas = RAYAS_GRUPO[g.id];
    return {
      id: g.id,
      nombre: g.id === 'otros' ? 'Derivados y otras clases' : g.nombre,
      color: COLOR_GRUPO_CLASE[g.id],
      ...(rayas ? { rayas } : {}),
    };
  }),
  familia: [
    { id: 'renta-fija', nombre: 'Renta fija', color: COLOR_FAMILIA['renta-fija'] },
    { id: 'renta-variable', nombre: 'Renta variable', color: COLOR_FAMILIA['renta-variable'] },
    { id: 'liquidez', nombre: 'Liquidez', color: COLOR_FAMILIA.liquidez },
    { id: 'alternativos', nombre: 'Alternativos', color: COLOR_FAMILIA.alternativos },
    {
      id: 'cripto',
      nombre: 'Bitcoin y cripto',
      color: COLOR_FAMILIA.cripto,
      ...(RAYAS_GRUPO.cripto ? { rayas: RAYAS_GRUPO.cripto } : {}),
    },
    { id: 'otros', nombre: 'Derivados y otras', color: COLOR_FAMILIA.otros },
  ],
  // Se arman con los portafolios del cliente (categoriasPortafolio)
  portafolio: [],
  calidad: (
    ['soberano', 'grado-inversion', 'especulativo', 'sin-calificacion', 'otra'] as CalidadCredito[]
  ).map((id) => ({ id, nombre: NOMBRE_CALIDAD[id], color: COLOR_CALIDAD[id] })),
  zona: [
    { id: 'local', nombre: 'Colombia', color: COLOR_ZONA.local },
    { id: 'internacional', nombre: 'Exterior', color: COLOR_ZONA.internacional },
    { id: 'sin-dato', nombre: 'Sin zona en el documento', color: COLOR_ZONA['sin-dato'] },
  ],
  moneda: (['cop', 'usd', 'eur', 'otras'] as Moneda[]).map((id) => ({
    id,
    nombre: NOMBRE_MONEDA[id],
    color: COLOR_MONEDA[id],
  })),
};

/** Las categorías de una dimensión, en su orden de referencia (nombre y color de cada parte) */
export const categoriasDe = (dimension: DimensionComposicion): readonly Categoria[] =>
  CATEGORIAS[dimension];

/**
 * Los portafolios del cliente de mayor a menor saldo, sumando todos sus contratos y no solo los elegidos: fija el
 * color de cada uno en «Por portafolio». A igual saldo, por código, para que el orden no cambie entre consultas.
 */
export function ordenPortafolios(
  porContrato: Readonly<Record<string, readonly { id: string; saldoFinal: number | null }[]>>,
): string[] {
  const saldos = new Map<string, number>();
  for (const ps of Object.values(porContrato))
    for (const p of ps) saldos.set(p.id, (saldos.get(p.id) ?? 0) + Math.max(0, p.saldoFinal ?? 0));
  return [...saldos].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([id]) => id);
}

/** Cuántos portafolios llevan color propio en «Por portafolio» */
export const PORTAFOLIOS_CON_COLOR = COLORES_PORTAFOLIO.length;

/**
 * Las categorías de la vista «Por portafolio»: los seis primeros de `orden` (los del cliente de mayor a menor saldo,
 * sin importar qué contratos se eligen, para que un portafolio no cambie de color al elegir) con color propio, y los
 * demás juntos en «Otros portafolios».
 */
function categoriasPortafolio(
  orden: readonly string[],
  nombres: ReadonlyMap<string, string>,
): { categorias: Categoria[]; deId: (id: string) => string } {
  const conColor = new Map(orden.slice(0, PORTAFOLIOS_CON_COLOR).map((id, i) => [id, i]));
  const categorias: Categoria[] = [
    ...[...conColor].map(([id, i]) => ({
      id,
      nombre: nombres.get(id) ?? id,
      color: COLORES_PORTAFOLIO[i] ?? COLOR_OTROS_PORTAFOLIOS,
    })),
    { id: OTROS_PORTAFOLIOS, nombre: 'Otros portafolios', color: COLOR_OTROS_PORTAFOLIOS },
  ];
  return { categorias, deId: (id) => (conColor.has(id) ? id : OTROS_PORTAFOLIOS) };
}

/** Familia de una clase agrupada, para el titular («62 % renta fija») */
export const FAMILIA_GRUPO = Object.fromEntries(GRUPOS.map((g) => [g.id, g.familia])) as Record<
  GrupoClase,
  (typeof GRUPOS)[number]['familia']
>;

/** Cómo reparte un portafolio su saldo en una dimensión, en % de la ficha; null si la ficha no trae esa tabla */
export function repartoDe(
  a: AnalisisFicha,
  dimension: DimensionComposicion,
): { id: string; pct: number }[] | null {
  if (dimension === 'clase' || dimension === 'familia') {
    if (!a.grupos.length) return null;
    const de = dimension === 'clase' ? grupoCliente : familiaCliente;
    const por = new Map<string, number>();
    for (const g of a.grupos) por.set(de(g.grupo), (por.get(de(g.grupo)) ?? 0) + g.pct);
    return [...por].map(([id, pct]) => ({ id, pct }));
  }
  if (dimension === 'calidad')
    return a.calidad.length ? a.calidad.map((c) => ({ id: c.id, pct: c.pct })) : null;
  if (dimension === 'moneda') return a.monedas?.length ? a.monedas.map((m) => ({ ...m })) : null;
  return a.zona
    ? [
        { id: 'local', pct: a.zona.local },
        { id: 'internacional', pct: a.zona.internacional },
        { id: 'sin-dato', pct: a.zona.sinDato },
      ]
    : null;
}

export interface Parte extends Categoria {
  /** Pesos */
  valor: number;
  /** Fracción del saldo (0.25 = 25 %) */
  pct: number;
  /** «Otros portafolios»: los portafolios que reúne, de mayor a menor */
  incluye?: { id: string; nombre: string; valor: number; pct: number }[];
}

export interface ComposicionDeContrato {
  numero: string;
  nombre: string;
  total: number;
  partes: Parte[];
}

export interface ComposicionCliente {
  dimension: DimensionComposicion;
  /** Saldo repartido (el de los portafolios con saldo) */
  total: number;
  /** Las partes con valor positivo, de la más grande a la más pequeña; «sin ficha» al final */
  partes: Parte[];
  /** Partes netas negativas (por ejemplo, derivados): no caben en la torta y se dicen aparte */
  negativas: Parte[];
  contratos: ComposicionDeContrato[];
  /** Portafolios distintos con saldo y, de ellos, cuántos tienen ficha guardada */
  portafolios: number;
  conFicha: number;
  /** Saldo de portafolios sin ficha guardada o cuya ficha no trae la tabla de esta dimensión */
  sinDato: { valor: number; soloSinFicha: boolean };
  /** Cuántos de los portafolios con ficha salen de su informe mensual (no tienen ficha técnica) */
  conInforme: number;
  /** Cortes de las fichas usadas */
  cortes: { desde: string; hasta: string } | null;
}

export interface ContratoComposicion {
  numero: string;
  nombre: string;
  portafolios: { id: string; saldo: number | null; nombre?: string }[];
}

export interface FichaAnalizada {
  corte: string;
  analisis: AnalisisFicha;
  /** La lectura salió del informe mensual */
  informe?: boolean;
}

const MINIMO = 0.5;

export function composicionCliente(
  contratos: ContratoComposicion[],
  fichas: ReadonlyMap<string, FichaAnalizada>,
  dimension: DimensionComposicion,
  /**
   * «Por portafolio»: los portafolios del cliente de mayor a menor saldo (todos sus contratos), que fija el color de
   * cada uno; sin él, el orden de los contratos elegidos
   */
  ordenPortafolios?: readonly string[],
): ComposicionCliente {
  const nombres = new Map(
    contratos.flatMap((c) =>
      c.portafolios.flatMap((p) => (p.nombre ? [[p.id, p.nombre] as const] : [])),
    ),
  );
  const saldoPortafolio = new Map<string, number>();
  for (const c of contratos)
    for (const p of c.portafolios)
      if ((p.saldo ?? 0) > 0)
        saldoPortafolio.set(p.id, (saldoPortafolio.get(p.id) ?? 0) + (p.saldo ?? 0));
  const porPortafolio =
    dimension === 'portafolio'
      ? categoriasPortafolio(
          ordenPortafolios ?? [...saldoPortafolio].sort((a, b) => b[1] - a[1]).map(([id]) => id),
          nombres,
        )
      : null;
  const categoriasBase = porPortafolio ? porPortafolio.categorias : CATEGORIAS[dimension];
  const conSaldo = new Set<string>();
  const usadas = new Set<string>();
  let sinFichaValor = 0;
  let sinTablaValor = 0;
  // Lo que queda sin dato porque el portafolio solo tiene informe mensual (no trae esa tabla o no dice la zona)
  let sinTablaInforme = 0;
  let sinZonaInforme = 0;
  let sinZonaOtro = 0;
  const cortes: string[] = [];

  const porContrato = contratos.map((c) => {
    const valores = new Map<string, number>();
    const sumar = (id: string, v: number) => valores.set(id, (valores.get(id) ?? 0) + v);
    let total = 0;
    for (const p of c.portafolios) {
      const saldo = p.saldo ?? 0;
      if (!(saldo > 0)) continue;
      total += saldo;
      conSaldo.add(p.id);
      if (porPortafolio) {
        sumar(porPortafolio.deId(p.id), saldo);
        continue;
      }
      const f = fichas.get(p.id);
      const reparto = f ? repartoDe(f.analisis, dimension) : null;
      const base = reparto?.reduce((t, x) => t + x.pct, 0) ?? 0;
      if (f) {
        usadas.add(p.id);
        cortes.push(f.corte);
      }
      if (!reparto || !(base > 0)) {
        sumar(SIN_FICHA, saldo);
        if (f) sinTablaValor += saldo;
        else sinFichaValor += saldo;
        if (f?.informe) sinTablaInforme += saldo;
        continue;
      }
      for (const x of reparto) {
        const v = (saldo * x.pct) / base;
        sumar(x.id, v);
        if (x.id === 'sin-dato') {
          if (f?.informe) sinZonaInforme += v;
          else sinZonaOtro += v;
        }
      }
    }
    return { numero: c.numero, nombre: c.nombre, total, valores };
  });

  // Si se sabe qué documento no trae el dato, se dice: «Informe mensual / Ficha técnica no reporta la zona»; si son
  // de los dos tipos, «Su documento no reporta…»
  const noReporta = (informe: number, otro: number) =>
    otro < MINIMO
      ? `Informe mensual no reporta ${NO_REPORTA[dimension]}`
      : informe < MINIMO
        ? `Ficha técnica no reporta ${NO_REPORTA[dimension]}`
        : `Su documento no reporta ${NO_REPORTA[dimension]}`;
  const categorias =
    dimension === 'zona' && sinZonaInforme + sinZonaOtro > 0
      ? categoriasBase.map((c) => (c.id === 'sin-dato' ? { ...c, nombre: noReporta(sinZonaInforme, sinZonaOtro) } : c))
      : categoriasBase;
  const sinFicha: Categoria = {
    id: SIN_FICHA,
    nombre:
      sinTablaValor > 0 && sinFichaValor === 0
        ? noReporta(sinTablaInforme, sinTablaValor - sinTablaInforme)
        : sinTablaValor > 0 && sinFichaValor > 0
        ? 'Sin ficha o sin el dato'
        : sinTablaValor > 0
          ? 'Sin el dato'
          : 'Sin ficha guardada',
    color: COLOR_SIN_FICHA,
  };
  const orden = [...categorias, sinFicha];
  const partesDe = (valores: Map<string, number>, total: number) =>
    orden.flatMap((cat): Parte[] => {
      const valor = valores.get(cat.id) ?? 0;
      return Math.abs(valor) >= MINIMO
        ? [{ ...cat, valor, pct: total > 0 ? valor / total : 0 }]
        : [];
    });

  const totales = new Map<string, number>();
  for (const c of porContrato)
    for (const [id, v] of c.valores) totales.set(id, (totales.get(id) ?? 0) + v);
  const total = porContrato.reduce((t, c) => t + c.total, 0);
  // De mayor a menor según el total (también en cada contrato, para que las barras se lean igual); «sin ficha» al final
  const lugar = new Map(
    [...categorias]
      .sort((a, b) => (totales.get(b.id) ?? 0) - (totales.get(a.id) ?? 0))
      .map((cat, i) => [cat.id, i]),
  );
  orden.sort((a, b) => (lugar.get(a.id) ?? Infinity) - (lugar.get(b.id) ?? Infinity));
  const todas = partesDe(totales, total).map((p) =>
    porPortafolio && p.id === OTROS_PORTAFOLIOS
      ? {
          ...p,
          incluye: [...saldoPortafolio]
            .filter(([id]) => porPortafolio.deId(id) === OTROS_PORTAFOLIOS)
            .sort((a, b) => b[1] - a[1])
            .map(([id, valor]) => ({
              id,
              nombre: nombres.get(id) ?? id,
              valor,
              pct: total > 0 ? valor / total : 0,
            })),
        }
      : p,
  );
  cortes.sort();

  return {
    dimension,
    total,
    partes: todas.filter((p) => p.valor > 0),
    negativas: todas.filter((p) => p.valor < 0),
    contratos: porContrato.map((c) => ({
      numero: c.numero,
      nombre: c.nombre,
      total: c.total,
      partes: partesDe(c.valores, c.total),
    })),
    portafolios: conSaldo.size,
    conFicha: [...conSaldo].filter((id) => usadas.has(id)).length,
    conInforme: [...conSaldo].filter((id) => usadas.has(id) && fichas.get(id)?.informe).length,
    sinDato: { valor: sinFichaValor + sinTablaValor, soloSinFicha: sinTablaValor === 0 },
    cortes: cortes.length ? { desde: cortes[0]!, hasta: cortes[cortes.length - 1]! } : null,
  };
}

/** Una clase agrupada en el centro de la torta: «69,4 % renta fija» */
export interface FamiliaResumen {
  id: FamiliaCliente | typeof SIN_FICHA;
  /** En minúscula, para leerse después del porcentaje */
  nombre: string;
  valor: number;
  /** Sobre el saldo repartido (el total de la torta): con «sin ficha», las familias suman 100 % */
  pct: number;
}

/** Lo que se ve en 0,0 % no se dice */
const MINIMO_FAMILIA = 0.0005;

/**
 * Las clases agrupadas del total (renta fija, renta variable, liquidez, alternativos, bitcoin, y derivados y otras) más el
 * saldo que no se reparte, de la mayor a la menor y con «sin ficha» al final: suman 100 % del total, como la torta.
 * Una familia neta negativa (derivados) va con su signo para que la suma cierre. Solo en las vistas por clase de
 * activo y por clases agrupadas.
 */
export function familiasDe(c: ComposicionCliente): FamiliaResumen[] | null {
  if (c.dimension !== 'clase' && c.dimension !== 'familia') return null;
  if (!(c.total > 0)) return null;
  const valores = new Map<FamiliaCliente, number>();
  for (const p of [...c.partes, ...c.negativas]) {
    if (p.id === SIN_FICHA) continue;
    const f =
      c.dimension === 'familia' ? (p.id as FamiliaCliente) : familiaCliente(p.id as GrupoClase);
    valores.set(f, (valores.get(f) ?? 0) + p.valor);
  }
  const familias: FamiliaResumen[] = CATEGORIAS.familia
    .map((cat) => {
      const valor = valores.get(cat.id as FamiliaCliente) ?? 0;
      return {
        id: cat.id as FamiliaCliente,
        nombre: cat.nombre.toLowerCase(),
        valor,
        pct: valor / c.total,
      };
    })
    .filter((f) => Math.abs(f.pct) >= MINIMO_FAMILIA)
    .sort((a, b) => b.valor - a.valor);
  const sinDato = c.partes.find((p) => p.id === SIN_FICHA);
  if (sinDato && sinDato.pct >= MINIMO_FAMILIA)
    familias.push({
      id: SIN_FICHA,
      nombre: c.sinDato.soloSinFicha ? 'sin ficha' : 'sin el dato',
      valor: sinDato.valor,
      pct: sinDato.pct,
    });
  return familias.length ? familias : null;
}
