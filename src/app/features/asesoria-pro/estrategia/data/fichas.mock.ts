// Fichas técnicas guardadas ficticias de los portafolios del catálogo, ya leídas, como las devuelve Contigo para el
// journey. La composición sale de la plantilla de su tipo (plantillas-ficha.ts y plantillas-informe.ts), con ruido por
// portafolio; la rentabilidad y la volatilidad, de su propia serie de valor de unidad al corte. El bitcoin no tiene
// ficha, el inmobiliario y los de pensión obligatoria y cesantías solo tienen informe mensual (traen la moneda) y unos
// pocos quedan con el corte del mes anterior. Emisores, cifras y textos son inventados.
import { FichaGuardada, FichasCliente } from '../interfaces/contigo';
import {
  Comparado,
  FichaTecnica,
  InversionPrincipal,
  Participacion,
  PeriodoFicha,
} from '../interfaces/ficha-tecnica';
import { Seccion } from '../interfaces/seccion';
import { aleatorio, huella, redondear, semilla } from './azar';
import { INICIO_HISTORIA, indiceHasta, isoDe, msDe, sumarDias } from './calendario';
import { PortafolioCatalogo, nombreCorto, portafolioDe } from './catalogo.mock';
import { efectivaAnual, variacionEntre, volatilidadAnual } from './medidas';
import { ClasePlantilla, PLANTILLAS_FICHA, PlantillaFicha } from './plantillas-ficha';
import { PLANTILLAS_INFORME } from './plantillas-informe';
import { SerieFondo, serieFondo } from './series';

/** Corte de las fichas vigentes y de las que quedaron con el mes anterior */
export const CORTE_FICHAS = '2026-10-31';
export const CORTE_MES_ANTERIOR = '2026-09-30';

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

/** Vencimiento de los certificados a término que lo tienen */
const VENCIMIENTOS: Readonly<Record<string, string>> = { SRF427: '2027-04-30' };

/** El último día del mes `meses` antes del de `fecha` (0: el de la misma fecha) */
const finDeMes = (fecha: string, meses: number): string => {
  const d = new Date(msDe(fecha));
  return isoDe(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1 - meses, 0));
};

/** Inicio de la ventana de cada periodo, para un corte */
function inicioPeriodo(periodo: PeriodoFicha, corte: string, inicio: string): string {
  switch (periodo) {
    case 'mes':
      return finDeMes(corte, 1);
    case 'trimestre':
      return finDeMes(corte, 3);
    case '6m':
      return finDeMes(corte, 6);
    case '1a':
      return finDeMes(corte, 12);
    case '2a':
      return finDeMes(corte, 24);
    case '5a':
      return finDeMes(corte, 60);
    case 'ytd':
      return `${Number(corte.slice(0, 4)) - 1}-12-31`;
    case 'inicio':
      return inicio;
  }
}

/** Rentabilidad efectiva anual y volatilidad del periodo, en % (null si el portafolio no existía al inicio) */
function cifras(s: SerieFondo, periodo: PeriodoFicha, corte: string, inicio: string) {
  const a = indiceHasta(inicioPeriodo(periodo, corte, inicio));
  const b = indiceHasta(corte);
  const v = a < s.inicio ? null : variacionEntre(s, a, b);
  if (v === null) return { rent: null, vol: null };
  const vol = volatilidadAnual(s, a, b);
  return {
    rent: redondear(efectivaAnual(v, a, b) * 100, 2),
    vol: vol === null ? null : redondear(vol * 100, 2),
  };
}

/** Reparte 100 entre las partes con un poco de ruido, en centésimas exactas, de mayor a menor */
function repartir(
  base: readonly (readonly [string, number])[],
  rnd: () => number,
): [string, number][] {
  const crudo = base.map(([n, v]) => [n, Math.max(0.5, v * (0.9 + rnd() * 0.2))] as const);
  const total = crudo.reduce((t, [, v]) => t + v, 0);
  const salida = crudo.map(([n, v]): [string, number] => [n, redondear((v / total) * 100, 2)]);
  salida.sort((a, b) => b[1] - a[1]);
  salida[0][1] = redondear(salida[0][1] + 100 - salida.reduce((t, [, v]) => t + v, 0), 2);
  return salida;
}

/** Suma por nombre lo que reparte cada clase (calificación o sector) */
function sumarPor(
  clases: [string, number][],
  reparto: (c: ClasePlantilla) => readonly (readonly [string, number])[],
  plantillas: ReadonlyMap<string, ClasePlantilla>,
): Participacion[] {
  const m = new Map<string, number>();
  for (const [nombre, pct] of clases) {
    const c = plantillas.get(nombre);
    for (const [n, f] of c ? reparto(c) : [['Otro', 1] as const])
      m.set(n, (m.get(n) ?? 0) + pct * f);
  }
  return [...m]
    .map(([nombre, pct]) => ({ nombre, pct: redondear(pct, 2) }))
    .sort((a, b) => b.pct - a.pct);
}

const participaciones = (xs: readonly (readonly [string, number])[]): Participacion[] =>
  xs.map(([nombre, pct]) => ({ nombre, pct }));

function fichaTecnica(
  p: PortafolioCatalogo,
  t: PlantillaFicha,
  s: SerieFondo,
  corte: string,
): FichaTecnica {
  const rnd = aleatorio(semilla(`ficha:${p.id}`));
  const plantillas = new Map(t.clases.map((c) => [c.clase, c]));
  const clases = repartir(
    t.clases.map((c) => [c.clase, c.pct] as const),
    rnd,
  );
  const principales: InversionPrincipal[] = clases
    .filter(([, pct]) => pct >= 3)
    .flatMap(([clase, pct]) => {
      const c = plantillas.get(clase);
      const emisores = p.emisores?.[clase] ?? c?.emisores ?? [];
      const sector = c?.sectores[0]?.[0] ?? null;
      return emisores.map(([emisor, f]) => ({
        emisor,
        tipo: clase,
        sector,
        pct: redondear(pct * f, 2),
      }));
    })
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 10);
  const periodos: PeriodoFicha[] = ['mes', 'trimestre', '1a', '5a', 'ytd'];
  const filas = periodos.map((periodo) => ({ periodo, ...cifras(s, periodo, corte, p.inicio) }));
  const rentabilidad: Comparado[] = filas.map(({ periodo, rent }) => ({
    periodo,
    portafolio: rent,
    benchmark: rent === null || !t.indice ? null : redondear(rent + (rnd() - 0.55) * 1.6, 2),
  }));
  const volatilidad: Comparado[] = filas.map(({ periodo, vol }) => ({
    periodo,
    portafolio: vol,
    benchmark: vol === null || !t.indice ? null : redondear(vol * (0.85 + rnd() * 0.3), 2),
  }));
  const comision = t.comision;
  const remuneracion = redondear(comision * (0.9 + rnd() * 0.08), 3);
  const totales = redondear(remuneracion + 0.001 + rnd() * 0.05, 3);
  const unAnio = rentabilidad.find((r) => r.periodo === '1a')?.portafolio ?? null;
  const rendimientos = Math.round(10_000 * ((unAnio ?? 0) + totales));
  const gastos = Math.round(10_000 * totales);
  const inicioOperaciones =
    p.inicio === INICIO_HISTORIA
      ? isoDe(
          Date.UTC(
            2004 + Math.floor(rnd() * 7),
            Math.floor(rnd() * 12),
            1 + Math.floor(rnd() * 27),
          ),
        )
      : p.inicio;
  return {
    nombre: nombreCorto(p.nombre).toUpperCase(),
    corte,
    inicioOperaciones,
    vencimiento: VENCIMIENTOS[p.id] ?? null,
    valorMillones: redondear(40_000 + rnd() * 900_000, 2),
    participes: 400 + Math.floor(rnd() * 30_000),
    plazoPermanencia: t.permanencia,
    calificacion: null,
    objetivo: t.objetivo,
    estrategia: `Invierte principalmente en ${clases
      .slice(0, 2)
      .map(([c]) => c.toLowerCase())
      .join(' y ')}, dentro de los límites de su reglamento.`,
    horizonte: t.horizonte,
    indiceReferencia: t.indice,
    costos: {
      comisionPct: comision,
      remuneracionPct: remuneracion,
      gastosPct: 0.001,
      totalesPct: totales,
      ejemplo: {
        inicial: 1_000_000,
        rendimientos,
        gastos,
        final: 1_000_000 + rendimientos - gastos,
      },
    },
    rentabilidad,
    volatilidad,
    clases: participaciones(clases),
    calificaciones: sumarPor(clases, (c) => c.calificaciones, plantillas),
    sectores: sumarPor(clases, (c) => c.sectores, plantillas),
    principales,
    avisos: [],
  };
}

function informeMensual(p: PortafolioCatalogo, s: SerieFondo, corte: string): FichaTecnica | null {
  const t = PLANTILLAS_INFORME[p.tipo];
  if (!t) return null;
  const rnd = aleatorio(semilla(`informe:${p.id}`));
  const corteRentabilidad = finDeMes(corte, t.rezago);
  const rentabilidad: Comparado[] = t.periodos.map((periodo) => {
    const rent =
      periodo === 'inicio' && t.inicioPct !== null
        ? t.inicioPct
        : cifras(s, periodo, corteRentabilidad, p.inicio).rent;
    return {
      periodo,
      portafolio: rent,
      benchmark: rent === null || !t.referencia ? null : redondear(rent - 0.2 - rnd() * 0.9, 2),
    };
  });
  const mes = new Date(msDe(corteRentabilidad));
  return {
    nombre: nombreCorto(p.nombre),
    corte,
    inicioOperaciones: null,
    vencimiento: null,
    valorMillones: t.valorMillones,
    participes: null,
    plazoPermanencia: null,
    calificacion: null,
    objetivo: t.objetivo,
    estrategia: null,
    horizonte: t.horizonte,
    indiceReferencia: null,
    costos: {
      comisionPct: null,
      remuneracionPct: null,
      gastosPct: null,
      totalesPct: null,
      ejemplo: null,
    },
    rentabilidad,
    volatilidad: [],
    clases: participaciones(t.clases),
    calificaciones: [],
    sectores: [],
    principales: t.principales.map(([emisor, pct]) => ({ emisor, tipo: null, sector: null, pct })),
    avisos: [],
    tipoDocumento: 'informe_mensual',
    monedas: participaciones(t.monedas),
    indicadores: participaciones(t.indicadores),
    notaRentabilidad: t.nota
      ? t.nota.replace('{corte}', `${MESES[mes.getUTCMonth()]} ${mes.getUTCFullYear()}`)
      : null,
  };
}

const memoria = new Map<string, FichaGuardada | null>();

function generar(id: string): FichaGuardada | null {
  const p = portafolioDe(id);
  const s = p ? serieFondo(p.id) : null;
  if (!p || !s || !p.documento) return null;
  const corte = p.fichaMesAnterior ? CORTE_MES_ANTERIOR : CORTE_FICHAS;
  const plantilla = PLANTILLAS_FICHA[p.tipo];
  const ficha =
    p.documento === 'informe_mensual'
      ? informeMensual(p, s, corte)
      : plantilla
        ? fichaTecnica(p, plantilla, s, corte)
        : null;
  if (!ficha) return null;
  // Leída unos días después del corte
  const leidaEn = `${sumarDias(corte, 2 + (semilla(p.id) % 3))}T14:00:00.000Z`;
  return {
    portafolio: p.id,
    sha256: huella(`${p.id}:${corte}`),
    fuente: 'origen',
    tipoDocumento: p.documento,
    leidaEn,
    ficha: { ...ficha, corte },
  };
}

/** La ficha guardada de un portafolio del catálogo (null si no tiene) */
export function fichaDe(id: string): FichaGuardada | null {
  const clave = id.trim().toUpperCase();
  if (!memoria.has(clave)) memoria.set(clave, generar(clave));
  return memoria.get(clave) ?? null;
}

/**
 * La ficha vigente guardada de cada portafolio pedido (sin importar mayúsculas; vuelve con el id como se pidió) y los
 * que no tienen: el bitcoin y cualquier id que no esté en el catálogo.
 */
export function fichasFicticias(ids: string[]): Seccion<FichasCliente> {
  const fichas: FichaGuardada[] = [];
  const sinFicha: string[] = [];
  for (const id of ids) {
    const f = fichaDe(id);
    if (f) fichas.push({ ...f, portafolio: id });
    else sinFicha.push(id);
  }
  return { estado: 'ok', datos: { fichas, sinFicha } };
}
