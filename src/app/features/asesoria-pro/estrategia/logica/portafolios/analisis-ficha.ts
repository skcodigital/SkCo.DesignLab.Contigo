/**
 * Análisis de la ficha técnica para el asesor: agrupa las clases de activo (renta fija pública y privada, local e
 * internacional, renta variable, alternativos, liquidez, derivados), describe el perfil por reglas visibles, la calidad
 * crediticia, dónde están los emisores, la concentración, el desempeño frente al índice de referencia y unas claves
 * para la conversación. Solo reorganiza lo que trae la ficha: nada se estima. Sin dependencias de la interfaz.
 */
import type {
  FichaTecnica,
  InversionPrincipal,
  Participacion,
} from '../../interfaces/ficha-tecnica';
import { esInforme, normal, suma } from './ficha-tecnica';

export type GrupoClase =
  | 'rf-publica'
  | 'rf-privada'
  | 'rf-local'
  | 'rf-internacional'
  | 'rv-local'
  | 'rv-internacional'
  | 'alternativos'
  | 'cripto'
  | 'liquidez'
  | 'derivados'
  | 'otros';

export const GRUPOS: {
  id: GrupoClase;
  nombre: string;
  familia: 'Renta fija' | 'Renta variable' | 'Otros';
}[] = [
  { id: 'rf-publica', nombre: 'Deuda pública', familia: 'Renta fija' },
  { id: 'rf-privada', nombre: 'Deuda privada', familia: 'Renta fija' },
  // El informe mensual no separa la deuda pública de la privada: «Renta Fija Local»
  { id: 'rf-local', nombre: 'Renta fija local', familia: 'Renta fija' },
  { id: 'rf-internacional', nombre: 'Renta fija internacional', familia: 'Renta fija' },
  { id: 'rv-local', nombre: 'Acciones Colombia', familia: 'Renta variable' },
  { id: 'rv-internacional', nombre: 'Renta variable internacional', familia: 'Renta variable' },
  { id: 'alternativos', nombre: 'Alternativos', familia: 'Otros' },
  // Validación con asesores (lote 2): Bitcoin aparte de los alternativos. PROVISIONAL hasta que se defina su categoría
  { id: 'cripto', nombre: 'Bitcoin y criptoactivos', familia: 'Otros' },
  { id: 'liquidez', nombre: 'Liquidez', familia: 'Otros' },
  { id: 'derivados', nombre: 'Derivados', familia: 'Otros' },
  { id: 'otros', nombre: 'Otras clases', familia: 'Otros' },
];

/** A qué grupo va cada clase de activo de la ficha (por palabras, sin tildes ni puntos) */
export function grupoDe(clase: string): GrupoClase {
  const n = normal(clase).replace(/\./g, '');
  if (/deuda publica|tes\b|soberan/.test(n)) return 'rf-publica';
  if (/deuda privada|bonos? (corporativ|privad)/.test(n)) return 'rf-privada';
  if (/^rf |renta fija|bonos?/.test(n)) {
    if (/internacional|exterior|extranjer/.test(n)) return 'rf-internacional';
    if (/\blocal\b|colombia/.test(n)) return 'rf-local';
    return n.startsWith('rf ') ? 'rf-internacional' : 'rf-privada';
  }
  if (/^rv |renta variable|acciones/.test(n)) {
    return /internacional|exterior|extranjer|global|usa|europa|emergente/.test(n) ||
      n.startsWith('rv ')
      ? 'rv-internacional'
      : 'rv-local';
  }
  if (/cripto|bitcoin|activos? digital/.test(n)) return 'cripto';
  if (/alternativ|inmobiliari|private equity|capital privado|commodit/.test(n))
    return 'alternativos';
  if (/liquidez|vista|disponible|caja/.test(n)) return 'liquidez';
  if (/derivad|forward|futuro|swap/.test(n)) return 'derivados';
  return 'otros';
}

export interface ClaseAgrupada {
  grupo: GrupoClase;
  nombre: string;
  pct: number;
  /** Las clases de la ficha que lo forman */
  clases: Participacion[];
}

export type Perfil =
  | 'Renta fija'
  | 'Mayormente renta fija'
  | 'Renta variable'
  | 'Mayormente renta variable'
  | 'Alternativo'
  | 'Liquidez'
  | 'Balanceado';

export const REGLA_PERFIL =
  'Renta fija o variable desde el 80 %; «mayormente» desde el 60 %; alternativo desde el 50 %; si no, balanceado.';

export type CalidadCredito =
  'soberano' | 'grado-inversion' | 'especulativo' | 'sin-calificacion' | 'otra';

export const NOMBRE_CALIDAD: Record<CalidadCredito, string> = {
  soberano: 'Nación',
  'grado-inversion': 'Grado de inversión',
  especulativo: 'Especulativo (BB+ o menor)',
  'sin-calificacion': 'Sin calificación (acciones, fondos)',
  otra: 'Otras calificaciones',
};

/** A qué nivel pertenece una calificación de la ficha («coAAA Local», «BB+ Internacional», «F1 + Local»…) */
export function calidadDe(calificacion: string): CalidadCredito {
  const n = normal(calificacion);
  if (/^nacion\b/.test(n)) return 'soberano';
  if (/sin calificacion|^acciones|^fondos?\b|^n\/?a$/.test(n)) return 'sin-calificacion';
  const c = n
    .replace(/\b(local|internacional|nacional|extranjer[ao])\b/g, '')
    .replace(/^co(?=[a-z])/, '')
    .replace(/\s+/g, '')
    .toUpperCase();
  if (/^(AAA|AA[+-]?|A[+-]?|BBB[+-]?)$/.test(c)) return 'grado-inversion';
  if (/^(A-?1\+?|A-?2|A-?3|F1\+?|F2|F3|VRR1\+?|VRR2|BRC1\+?|BRC2|P-?1|P-?2|DP1\+?)$/.test(c))
    return 'grado-inversion';
  if (/^(BB[+-]?|B[+-]?|CCC[+-]?|CC|C|D|E)$/.test(c)) return 'especulativo';
  return 'otra';
}

export type Zona = 'local' | 'internacional' | 'sin-dato';

export type Moneda = 'cop' | 'usd' | 'eur' | 'otras';

export const NOMBRE_MONEDA: Record<Moneda, string> = {
  cop: 'Pesos',
  usd: 'Dólares',
  eur: 'Euros',
  otras: 'Otras monedas',
};

/** «COP», «USD», «EUR», «OTROS» (y cualquier otro código) del informe mensual */
export function monedaDe(codigo: string): Moneda {
  const c = normal(codigo);
  return c === 'cop' ? 'cop' : c === 'usd' ? 'usd' : c === 'eur' ? 'eur' : 'otras';
}

/** Local o del exterior según el sector económico de la ficha («Financiero Local», «Fondo Internacional»…) */
export function zonaDe(sector: string): Zona {
  const n = normal(sector);
  if (/internacional|extranjer|exterior|global/.test(n)) return 'internacional';
  if (/local|nacion|cuasisoberano|colombia/.test(n)) return 'local';
  return 'sin-dato';
}

export interface AnalisisFicha {
  grupos: ClaseAgrupada[];
  rentaFija: number;
  rentaVariable: number;
  perfil: Perfil | null;
  calidad: { id: CalidadCredito; pct: number; calificaciones: Participacion[] }[];
  zona: { local: number; internacional: number; sinDato: number } | null;
  /** De dónde sale la zona: el sector económico (ficha técnica) o el nombre de la clase de activo (informe mensual) */
  zonaSegun: 'sector' | 'clase' | null;
  /** Composición por moneda sin cobertura (solo el informe mensual); null si el documento no la trae */
  monedas: { id: Moneda; pct: number }[] | null;
  /** Por emisor (sumando sus filas), de mayor a menor */
  emisores: { emisor: string; pct: number; tipos: string[] }[];
  concentracion: { principal: { emisor: string; pct: number } | null; cinco: number | null };
  desempeno: {
    rent1a: { portafolio: number | null; benchmark: number | null; diferencia: number | null };
    rent5a: { portafolio: number | null; benchmark: number | null; diferencia: number | null };
    vol1a: { portafolio: number | null; benchmark: number | null };
  };
  claves: string[];
}

export const MAX_CLAVES_FICHA = 4;

const pct0 = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const pct2 = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** 55.8 → «56 %» */
export const fmtP0 = (v: number) => `${pct0.format(v)} %`;
/** 4.96 → «4,96 %» */
export const fmtP2 = (v: number) => `${pct2.format(Math.abs(v) < 0.005 ? 0 : v)} %`;

/** Cómo se nombra cada grupo dentro de una frase */
const EN_FRASE: Record<GrupoClase, string> = {
  'rf-publica': 'deuda pública',
  'rf-privada': 'deuda privada',
  'rf-local': 'renta fija local',
  'rf-internacional': 'renta fija internacional',
  'rv-local': 'acciones de Colombia',
  'rv-internacional': 'renta variable internacional',
  alternativos: 'alternativos',
  cripto: 'bitcoin y criptoactivos',
  liquidez: 'liquidez',
  derivados: 'derivados',
  otros: 'otras clases',
};

function perfilDe(rf: number, rv: number, alt: number, liq: number): Perfil {
  if (liq >= 80) return 'Liquidez';
  if (rf >= 80) return 'Renta fija';
  if (rv >= 80) return 'Renta variable';
  if (alt >= 50) return 'Alternativo';
  if (rf >= 60) return 'Mayormente renta fija';
  if (rv >= 60) return 'Mayormente renta variable';
  return 'Balanceado';
}

const diferencia = (a: number | null, b: number | null) =>
  a === null || b === null ? null : a - b;

function emisoresDe(principales: InversionPrincipal[]): AnalisisFicha['emisores'] {
  const m = new Map<string, { emisor: string; pct: number; tipos: Set<string> }>();
  for (const p of principales) {
    const k = normal(p.emisor).replace(/[.,]/g, '');
    const actual = m.get(k) ?? { emisor: p.emisor, pct: 0, tipos: new Set<string>() };
    actual.pct += p.menor ? 0 : p.pct;
    if (p.tipo) actual.tipos.add(p.tipo);
    m.set(k, actual);
  }
  return [...m.values()]
    .map((x) => ({ emisor: x.emisor, pct: x.pct, tipos: [...x.tipos] }))
    .sort((a, b) => b.pct - a.pct);
}

/** Frases para la conversación, de lo más general a lo más específico; las que no tienen datos no salen */
function clavesDe(a: Omit<AnalisisFicha, 'claves'>, f: FichaTecnica): string[] {
  const claves: string[] = [];
  const g = (id: GrupoClase) => a.grupos.find((x) => x.grupo === id)?.pct ?? 0;
  const rfLocal = g('rf-publica') + g('rf-privada');
  if (a.perfil) {
    const partes = a.grupos
      .filter((x) => x.pct >= 5 && x.grupo !== 'derivados')
      .slice(0, 3)
      .map((x) => `${fmtP0(x.pct)} ${EN_FRASE[x.grupo]}`);
    if (rfLocal >= 30 && g('rf-publica') > 0 && g('rf-privada') > 0) {
      claves.push(
        `${a.perfil}: el ${fmtP0(rfLocal)} está en renta fija colombiana (${fmtP0(g('rf-publica'))} deuda pública y ${fmtP0(g('rf-privada'))} deuda privada)${a.rentaVariable >= 5 ? ` y el ${fmtP0(a.rentaVariable)} en renta variable` : ''}.`,
      );
    } else if (partes.length) {
      claves.push(`${a.perfil}: ${partes.join(', ')}.`);
    }
  }
  const p = a.concentracion.principal;
  if (p && p.pct >= 15) {
    claves.push(`El principal emisor es ${p.emisor}, con el ${fmtP0(p.pct)} del portafolio.`);
  }
  const r = a.desempeno.rent1a;
  // El informe de las obligatorias compara con el promedio ponderado de las AFP y su rentabilidad tiene otro corte
  const de =
    esInforme(f) && f.indiceReferencia
      ? `del ${f.indiceReferencia.texto}`
      : 'de su índice de referencia';
  const corteRent = corteRentabilidad(f.notaRentabilidad);
  const cuando = corteRent ? ` (rentabilidad con corte ${corteRent})` : '';
  if (r.portafolio !== null && r.benchmark !== null && r.diferencia !== null) {
    claves.push(
      `En el último año rindió ${fmtP2(r.portafolio)} contra ${fmtP2(r.benchmark)} ${de}${cuando} (${r.diferencia >= 0 ? '+' : '−'}${pct2.format(Math.abs(r.diferencia))} puntos).`,
    );
  } else if (r.portafolio !== null && esInforme(f)) {
    claves.push(`En el último año rindió ${fmtP2(r.portafolio)} efectivo anual${cuando}.`);
  } else if (r.portafolio !== null && !f.indiceReferencia) {
    claves.push(
      `En el último año rindió ${fmtP2(r.portafolio)}; no tiene índice de referencia para compararlo.`,
    );
  }
  const esp = a.calidad.find((c) => c.id === 'especulativo')?.pct ?? 0;
  if (esp >= 1) claves.push(`El ${fmtP0(esp)} está en calificación especulativa (BB+ o menor).`);
  const extranjera = a.monedas?.filter((m) => m.id !== 'cop').reduce((t, m) => t + m.pct, 0) ?? 0;
  if (extranjera >= 20) {
    claves.push(
      `El ${fmtP0(extranjera)} está en monedas distintas al peso, sin contar la cobertura cambiaria.`,
    );
  } else if (a.zona && a.zona.internacional >= 20) {
    claves.push(
      a.zonaSegun === 'clase'
        ? `El ${fmtP0(a.zona.internacional)} está en clases de activo internacionales.`
        : `El ${fmtP0(a.zona.internacional)} está en emisores o fondos del exterior.`,
    );
  }
  if (f.horizonte) claves.push(`Horizonte recomendado: ${f.horizonte.replace(/\.$/, '')}.`);
  return claves.slice(0, MAX_CLAVES_FICHA);
}

/** «… tienen corte Agosto 2026 …» → «Agosto 2026» */
export function corteRentabilidad(nota: string | null | undefined): string | null {
  const m = nota ? /\bcorte\s+([A-Za-zÁÉÍÓÚáéíóú]+\s+(?:de\s+)?\d{4})/.exec(nota) : null;
  return m ? m[1]! : null;
}

/** Local, exterior o sin dato de una lista de participaciones, por su nombre */
function zonaDeTabla(xs: Participacion[]): NonNullable<AnalisisFicha['zona']> {
  const zona = { local: 0, internacional: 0, sinDato: 0 };
  for (const s of xs) {
    const z = zonaDe(s.nombre);
    const v = s.menor ? 0 : s.pct;
    if (z === 'local') zona.local += v;
    else if (z === 'internacional') zona.internacional += v;
    else zona.sinDato += v;
  }
  return zona;
}

export function analizarFicha(f: FichaTecnica): AnalisisFicha {
  const porGrupo = new Map<GrupoClase, Participacion[]>();
  for (const c of f.clases) {
    const id = grupoDe(c.nombre);
    porGrupo.set(id, [...(porGrupo.get(id) ?? []), c]);
  }
  const grupos: ClaseAgrupada[] = GRUPOS.flatMap((x) => {
    const clases = porGrupo.get(x.id);
    return clases
      ? [
          {
            grupo: x.id,
            nombre: x.id === 'otros' ? clases.map((c) => c.nombre).join(', ') : x.nombre,
            pct: suma(clases),
            clases,
          },
        ]
      : [];
  }).sort((a, b) => b.pct - a.pct);
  const g = (id: GrupoClase) => grupos.find((x) => x.grupo === id)?.pct ?? 0;
  const rentaFija = g('rf-publica') + g('rf-privada') + g('rf-local') + g('rf-internacional');
  const rentaVariable = g('rv-local') + g('rv-internacional');

  const porCalidad = new Map<CalidadCredito, Participacion[]>();
  for (const c of f.calificaciones) {
    const id = calidadDe(c.nombre);
    porCalidad.set(id, [...(porCalidad.get(id) ?? []), c]);
  }
  const calidad = (
    ['soberano', 'grado-inversion', 'especulativo', 'sin-calificacion', 'otra'] as CalidadCredito[]
  ).flatMap((id) => {
    const xs = porCalidad.get(id);
    return xs ? [{ id, pct: suma(xs), calificaciones: xs }] : [];
  });

  // La ficha técnica dice la zona en el sector económico; el informe mensual, en el nombre de la clase
  // («Renta Fija Local», «Acciones Internacional»); alternativos y liquidez del informe no la dicen
  const zonaSegun: AnalisisFicha['zonaSegun'] = f.sectores.length
    ? 'sector'
    : esInforme(f) && f.clases.length
      ? 'clase'
      : null;
  const zona =
    zonaSegun === 'sector'
      ? zonaDeTabla(f.sectores)
      : zonaSegun === 'clase'
        ? zonaDeTabla(f.clases)
        : null;

  const porMoneda = new Map<Moneda, number>();
  for (const m of f.monedas ?? [])
    porMoneda.set(
      monedaDe(m.nombre),
      (porMoneda.get(monedaDe(m.nombre)) ?? 0) + (m.menor ? 0 : m.pct),
    );
  const monedas = f.monedas?.length
    ? (['cop', 'usd', 'eur', 'otras'] as Moneda[]).flatMap((id) => {
        const pct = porMoneda.get(id);
        return pct === undefined ? [] : [{ id, pct }];
      })
    : null;

  const emisores = emisoresDe(f.principales);
  const positivos = emisores.filter((e) => e.pct > 0);
  const rent = (p: string) => f.rentabilidad.find((x) => x.periodo === p);
  const vol = f.volatilidad.find((x) => x.periodo === '1a');
  const base: Omit<AnalisisFicha, 'claves'> = {
    grupos,
    rentaFija,
    rentaVariable,
    perfil: f.clases.length
      ? perfilDe(rentaFija, rentaVariable, g('alternativos') + g('cripto'), g('liquidez'))
      : null,
    calidad,
    zona,
    zonaSegun,
    monedas,
    emisores,
    concentracion: {
      principal: positivos[0] ? { emisor: positivos[0].emisor, pct: positivos[0].pct } : null,
      cinco: positivos.length ? positivos.slice(0, 5).reduce((t, e) => t + e.pct, 0) : null,
    },
    desempeno: {
      rent1a: {
        portafolio: rent('1a')?.portafolio ?? null,
        benchmark: rent('1a')?.benchmark ?? null,
        diferencia: diferencia(rent('1a')?.portafolio ?? null, rent('1a')?.benchmark ?? null),
      },
      rent5a: {
        portafolio: rent('5a')?.portafolio ?? null,
        benchmark: rent('5a')?.benchmark ?? null,
        diferencia: diferencia(rent('5a')?.portafolio ?? null, rent('5a')?.benchmark ?? null),
      },
      vol1a: { portafolio: vol?.portafolio ?? null, benchmark: vol?.benchmark ?? null },
    },
  };
  return { ...base, claves: clavesDe(base, f) };
}
