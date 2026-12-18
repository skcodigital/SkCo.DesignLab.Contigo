import { ClienteCartera, IdOportunidad, PerfilRiesgo, Portafolio, Rango, Segmento } from '../data/mis-clientes.mock';

/** Nombre del producto MFund en la lista de contratos del cliente. */
const MFUND = 'Multifund';
const ORDEN_PORTAFOLIOS: readonly Portafolio[] = ['Strategist', 'Especial'];

/** El cliente tiene al menos un contrato MFund (Multifund). */
export function tieneMfund(c: ClienteCartera): boolean {
  return c.productos.some((p) => p.nombre === MFUND);
}

/** Portafolios de sus contratos, sin repetir y en orden fijo (Strategist, Especial). Vacío si no tiene. */
export function portafolios(c: ClienteCartera): Portafolio[] {
  const usados = new Set(c.productos.map((p) => p.portafolio));
  return ORDEN_PORTAFOLIOS.filter((p) => usados.has(p));
}

export interface FiltroCartera {
  readonly texto: string;
  readonly oportunidad: IdOportunidad | null;
  readonly segmento: 'Todos' | Segmento;
  /** Perfiles de riesgo marcados en «Más filtros» (vacío = todos). */
  readonly riesgos?: ReadonlySet<PerfilRiesgo>;
  /** «Tiene MFund»: 'si', 'no' o ambos (vacío = todos). */
  readonly mfund?: ReadonlySet<'si' | 'no'>;
}

/** Filtra por oportunidad, segmento y texto (nombre, correo, celular o cédula con o sin puntos), sin importar tildes. */
export function filtrarClientes(clientes: readonly ClienteCartera[], f: FiltroCartera): ClienteCartera[] {
  const q = normalizar(f.texto.trim());
  const digitos = f.texto.replace(/\D/g, '');
  return clientes.filter(
    (c) =>
      (!f.oportunidad || c.oportunidades.includes(f.oportunidad)) &&
      (f.segmento === 'Todos' || c.segmento === f.segmento) &&
      (!f.riesgos?.size || f.riesgos.has(c.perfilRiesgo)) &&
      (!f.mfund?.size || f.mfund.has(tieneMfund(c) ? 'si' : 'no')) &&
      (!q ||
        normalizar(c.nombre).includes(q) ||
        c.correo.toLowerCase().includes(q) ||
        (digitos.length > 0 && (c.cc.includes(digitos) || c.celular.includes(digitos)))),
  );
}

function normalizar(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** «$ 1.840.250.000» */
export function pesos(valor: number): string {
  return '$ ' + Math.round(valor).toLocaleString('es-CO').replace(/,/g, '.');
}

/** Miles de millones: 1.21e12 → «$ 1.210 mil M». */
export function milMillones(valor: number): string {
  return '$ ' + Math.round(valor / 1e9).toLocaleString('es-CO').replace(/,/g, '.') + ' mil M';
}

const PUNTOS: Readonly<Record<Rango, number>> = { '1M': 22, '3M': 40, '6M': 60, '1A': 80 };
const SEMILLA: Readonly<Record<Rango, number>> = { '1M': 7, '3M': 13, '6M': 29, '1A': 41 };

/** Serie de ejemplo del saldo administrado (determinística por rango), escalada para terminar en `actual`. */
export function serieSaldo(rango: Rango, actual: number): number[] {
  let semilla = SEMILLA[rango];
  let v = 1000;
  const out: number[] = [];
  for (let i = 0; i < PUNTOS[rango]; i++) {
    semilla = (semilla * 16807) % 2147483647;
    v += ((semilla % 1000) / 1000 - 0.44) * 14;
    out.push(v);
  }
  const escala = actual / out[out.length - 1];
  return out.map((x) => x * escala);
}

/** Variación porcentual entre el primer y el último punto. */
export function variacion(serie: readonly number[]): number {
  return serie.length < 2 ? 0 : ((serie[serie.length - 1] - serie[0]) / serie[0]) * 100;
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** «AAAA-MM-DD» → [año, mes (0-11), día], sin pasar por zonas horarias. */
function partes(fecha: string): [number, number, number] {
  const [a, m, d] = fecha.split('-').map(Number);
  return [a, m - 1, d];
}

/** Fecha de vinculación: la del contrato más antiguo, como «AAAA/MM/DD». */
export function fechaVinculacion(c: ClienteCartera): string {
  const primera = c.productos.map((p) => p.inicio).sort()[0];
  return primera ? primera.replace(/-/g, '/') : '—';
}

/** «9.84» → «9,84 %»; sin dato, «—». */
export function porcentaje(valor: number | undefined): string {
  if (valor === undefined) return '—';
  return `${valor.toFixed(2).replace('.', ',').replace('-', '−')} %`;
}

/** «1978-03-14» → «14 mar 1978». */
export function fechaCorta(fecha: string): string {
  const [a, m, d] = partes(fecha);
  return `${d} ${MESES[m]} ${a}`;
}

/** Edad cumplida a la fecha `hoy`. */
export function edad(nacimiento: string, hoy: Date): number {
  const [a, m, d] = partes(nacimiento);
  const yaCumplio = hoy.getMonth() > m || (hoy.getMonth() === m && hoy.getDate() >= d);
  return hoy.getFullYear() - a - (yaCumplio ? 0 : 1);
}

/** Días que faltan para el próximo cumpleaños (0 = hoy). Un 29 de febrero se celebra el 28 en años no bisiestos. */
export function diasParaCumple(nacimiento: string, hoy: Date): number {
  const [, m, d] = partes(nacimiento);
  const base = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const en = (anio: number) => new Date(anio, m, m === 1 && d === 29 && new Date(anio, 1, 29).getMonth() !== 1 ? 28 : d);
  let prox = en(base.getFullYear());
  if (prox < base) prox = en(base.getFullYear() + 1);
  return Math.round((prox.getTime() - base.getTime()) / 86_400_000);
}

/** Aviso de cumpleaños cercano (30 días o menos); vacío si falta más. */
export function avisoCumple(dias: number): string {
  if (dias > 30) return '';
  if (dias === 0) return 'Cumple hoy';
  if (dias === 1) return 'Cumple mañana';
  return `Cumple en ${dias} días`;
}

/** «3001234518» → «300 123 4518». */
export function celular(n: string): string {
  return n.length === 10 ? `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}` : n;
}
