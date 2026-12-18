/**
 * Movimientos de Multifund (Figma Portal Contigo, nodo 41663:44115; mejoras 2026-11-30, prototipo «Nuevo Contigo»):
 * tipos de movimiento con su conteo, panel «Más filtros» (tipo, periodo, tipo de aporte, opciones de retiros, columnas),
 * orden por columna y paginación. Aquí va la lógica pura; el componente solo pinta.
 */

export type GrupoMovMf = 'base' | 'aportes' | 'retiros' | 'transferencias';
export type FiltroTipoMf = 'todos' | 'aportes' | 'vigentes' | 'retiros' | 'transferencias';
export type DestinatarioMf = 'titular' | 'tercero';
export type MetodoMf = 'cheque' | 'girado' | 'ach';
export type BancoMf = 'bogota' | 'bancolombia' | 'bbva';

/** Una línea del «Detalle de unidades» de una sustitución de fondo: lo que se vende de un portafolio y se compra en otro. */
export interface UnidadMovMf {
  readonly portafolio: string;
  readonly tipo: 'Compra' | 'Venta';
  /** Negativas en la venta. */
  readonly unidades: number;
  readonly valorUnidad: number;
  /** unidades × valor de unidad; negativo en la venta. */
  readonly total: number;
}

/** Fila de la tabla. Los campos opcionales dependen del tipo (aporte, retiro o transferencia). */
export interface MovimientoMf {
  readonly tipo: string;
  /** dd/mm/aaaa */
  readonly fecha: string;
  readonly bruto: number;
  readonly neto: number;
  readonly cert?: boolean;
  readonly exento?: boolean;
  readonly conting?: boolean;
  readonly traslado?: boolean;
  /** Aporte que aún tiene saldo en el contrato. */
  readonly vigente?: boolean;
  readonly rentab?: number;
  readonly capital?: number;
  readonly rend?: number;
  readonly origen?: string;
  readonly destino?: string;
  readonly dest?: DestinatarioMf;
  readonly metodo?: MetodoMf;
  readonly banco?: BancoMf | '';
  /** Sustitución de fondo: portafolios que vende y compra. */
  readonly unidades?: readonly UnidadMovMf[];
}

export interface ColumnaMovMf {
  readonly id: string;
  readonly titulo: string;
  readonly valor: (f: MovimientoMf) => string;
}

export type OpcionAporte = 'cert' | 'nocert' | 'exento' | 'noexento' | 'conting' | 'noconting';
export type PeriodoMf = '1' | '2' | '3' | '6' | 'ytd' | '12' | 'anterior' | '36' | '60' | 'custom';

export interface FiltrosMovMf {
  readonly tipo: FiltroTipoMf;
  readonly periodo: PeriodoMf;
  /** aaaa-mm-dd (periodo personalizado) */
  readonly desde: string;
  readonly hasta: string;
  readonly opc: ReadonlySet<string>;
  readonly opcr: ReadonlySet<string>;
  readonly cols: Readonly<Record<GrupoMovMf, ReadonlySet<string>>>;
}

export interface OrdenMovMf {
  readonly col: string | null;
  readonly dir: 1 | -1;
}

/** Fecha de corte de los datos de ejemplo. */
export const HOY_MOV_MF = new Date(2026, 10, 30);

export const TIPOS_MOV_MF: readonly { readonly id: FiltroTipoMf; readonly nombre: string }[] = [
  { id: 'todos', nombre: 'Todos' },
  { id: 'aportes', nombre: 'Todos los aportes' },
  { id: 'vigentes', nombre: 'Aportes vigentes' },
  { id: 'retiros', nombre: 'Retiros' },
  { id: 'transferencias', nombre: 'Transferencias' },
];

/** Opciones del Figma 41758:83884. Por defecto «Últimos 5 años», que cubre todos los movimientos de ejemplo. */
export const PERIODOS_MOV_MF: readonly { readonly id: PeriodoMf; readonly nombre: string }[] = [
  { id: '1', nombre: 'Último mes' },
  { id: '2', nombre: 'Últimos 2 meses' },
  { id: '3', nombre: 'Últimos 3 meses' },
  { id: '6', nombre: 'Últimos 6 meses' },
  { id: 'ytd', nombre: 'Año en curso (YTD)' },
  { id: '12', nombre: 'Último año (últimos 12 meses)' },
  { id: 'anterior', nombre: 'Año calendario anterior' },
  { id: '36', nombre: 'Últimos 3 años' },
  { id: '60', nombre: 'Últimos 5 años' },
  { id: 'custom', nombre: 'Personalizado' },
];
export const PERIODO_DEF: PeriodoMf = '60';

export const OPCIONES_APORTE: readonly { readonly id: OpcionAporte; readonly nombre: string }[] = [
  { id: 'cert', nombre: 'Certificados' },
  { id: 'nocert', nombre: 'Sin certificar' },
  { id: 'exento', nombre: 'Exentos' },
  { id: 'noexento', nombre: 'No exentos' },
  { id: 'conting', nombre: 'Con cuenta contingente' },
  { id: 'noconting', nombre: 'Sin cuenta contingente' },
];

export const OPCIONES_RETIRO: readonly {
  readonly titulo: string;
  readonly opciones: readonly { readonly id: string; readonly nombre: string }[];
}[] = [
  { titulo: 'Destinatario', opciones: [{ id: 'd:titular', nombre: 'Titular' }, { id: 'd:tercero', nombre: 'Tercero' }] },
  {
    titulo: 'Método',
    opciones: [
      { id: 'm:cheque', nombre: 'Cheque' },
      { id: 'm:girado', nombre: 'Girado a cuenta' },
      { id: 'm:ach', nombre: 'Transferencia ACH' },
    ],
  },
  {
    titulo: 'Banco destino',
    opciones: [
      { id: 'b:bogota', nombre: 'Banco de Bogotá' },
      { id: 'b:bancolombia', nombre: 'Bancolombia' },
      { id: 'b:bbva', nombre: 'BBVA' },
    ],
  },
];
export const OPCR_TODAS: readonly string[] = OPCIONES_RETIRO.flatMap((g) => g.opciones.map((o) => o.id));

const GRUPO_TIPOS: Readonly<Record<'aportes' | 'retiros' | 'transferencias', readonly string[]>> = {
  aportes: ['Aporte programado', 'Aporte único'],
  retiros: ['Retiro'],
  transferencias: ['Transferencia', 'Transferencia automática'],
};

const METODO: Readonly<Record<MetodoMf, string>> = { cheque: 'Cheque', girado: 'Girado a cuenta', ach: 'Transferencia ACH' };
const BANCO: Readonly<Record<BancoMf, string>> = { bogota: 'Banco de Bogotá', bancolombia: 'Bancolombia', bbva: 'BBVA' };
const CUENTA: Readonly<Record<BancoMf, string>> = {
  bogota: 'Ahorros ***4521',
  bancolombia: 'Ahorros ***7730',
  bbva: 'Corriente ***1185',
};

export const pesos = (n: number): string => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('es-CO');
/** Pesos con dos decimales, como el detalle de unidades de Contigo: $11.938,28 / -$8.500.000,00. */
export const pesosDec = (n: number): string =>
  (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Unidades con dos decimales: 712,00 / -537,25. */
export const unidadesMov = (n: number): string =>
  n.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Movimientos que abren «Detalle del movimiento». */
export const tieneDetalleMov = (m: MovimientoMf): boolean => !!m.unidades?.length;
const sino = (v: boolean | undefined): string => (v ? 'Sí' : 'No');
/** Aporte programado y aporte único se muestran igual: «Aporte». */
export const tipoVisible = (s: string): string => (/^Aporte /.test(s) ? 'Aporte' : s);

export function fechaMov(s: string): Date {
  const [d, m, y] = s.split('/').map(Number);
  return new Date(y, m - 1, d);
}

const BASE: readonly ColumnaMovMf[] = [
  { id: 'tipo', titulo: 'Tipo', valor: (f) => tipoVisible(f.tipo) },
  { id: 'fecha', titulo: 'Fecha efectiva', valor: (f) => f.fecha },
  { id: 'bruto', titulo: 'Valor bruto', valor: (f) => pesos(f.bruto) },
  { id: 'neto', titulo: 'Valor neto', valor: (f) => pesos(f.neto) },
];

export const COLUMNAS_MOV_MF: Readonly<Record<GrupoMovMf, readonly ColumnaMovMf[]>> = {
  base: BASE,
  transferencias: [
    BASE[0],
    BASE[1],
    { id: 'origen', titulo: 'Portafolio origen', valor: (f) => f.origen ?? '—' },
    { id: 'destino', titulo: 'Portafolio destino', valor: (f) => f.destino ?? '—' },
    BASE[2],
    BASE[3],
  ],
  retiros: [
    ...BASE,
    { id: 'metodo', titulo: 'Método de pago', valor: (f) => (f.metodo ? METODO[f.metodo] : '—') },
    { id: 'dest', titulo: 'Destinatario', valor: (f) => (f.dest === 'titular' ? 'Titular' : 'Tercero') },
    { id: 'iddest', titulo: 'ID Destinatario', valor: (f) => (f.dest === 'titular' ? 'CC ***1111' : 'CC ***5523') },
    { id: 'cuenta', titulo: 'Cuenta bancaria', valor: (f) => (f.banco ? CUENTA[f.banco] : '—') },
    { id: 'banco', titulo: 'Banco destino', valor: (f) => (f.banco ? BANCO[f.banco] : '—') },
  ],
  aportes: [
    ...BASE,
    { id: 'capital', titulo: 'Saldo capital', valor: (f) => pesos(f.capital ?? 0) },
    { id: 'rend', titulo: 'Saldo rendimientos', valor: (f) => pesos(f.rend ?? 0) },
    { id: 'conting', titulo: 'Cuenta contingente', valor: (f) => sino(f.conting) },
    { id: 'cert', titulo: 'Aporte certificado', valor: (f) => sino(f.cert) },
    { id: 'exento', titulo: 'Aporte exento', valor: (f) => sino(f.exento) },
    { id: 'traslado', titulo: 'Aporte traslado', valor: (f) => sino(f.traslado) },
    {
      id: 'rentab',
      titulo: 'Rentabilidad histórica',
      valor: (f) =>
        (f.rentab ?? 0).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' % E.A.',
    },
  ],
};

export const esFiltroAporte = (k: FiltroTipoMf): boolean => k === 'aportes' || k === 'vigentes';
export const grupoDe = (k: FiltroTipoMf): GrupoMovMf =>
  esFiltroAporte(k) ? 'aportes' : k === 'retiros' || k === 'transferencias' ? k : 'base';

export function deTipo(filas: readonly MovimientoMf[], k: FiltroTipoMf): readonly MovimientoMf[] {
  if (k === 'todos') return filas;
  if (k === 'vigentes') return filas.filter((f) => GRUPO_TIPOS.aportes.includes(f.tipo) && f.vigente);
  return filas.filter((f) => GRUPO_TIPOS[k].includes(f.tipo));
}

export function columnasIniciales(): Record<GrupoMovMf, ReadonlySet<string>> {
  const cols = (g: GrupoMovMf): ReadonlySet<string> => new Set(COLUMNAS_MOV_MF[g].map((c) => c.id));
  return { base: cols('base'), aportes: cols('aportes'), retiros: cols('retiros'), transferencias: cols('transferencias') };
}

export function filtrosIniciales(): FiltrosMovMf {
  return {
    tipo: 'todos',
    periodo: PERIODO_DEF,
    desde: '',
    hasta: '',
    opc: new Set(OPCIONES_APORTE.map((o) => o.id)),
    opcr: new Set(OPCR_TODAS),
    cols: columnasIniciales(),
  };
}

export function rangoPeriodo(f: FiltrosMovMf, hoy = HOY_MOV_MF): [Date, Date] | null {
  const k = f.periodo;
  const fin = new Date(hoy);
  if (k === 'ytd') return [new Date(hoy.getFullYear(), 0, 1), fin];
  if (k === 'anterior') return [new Date(hoy.getFullYear() - 1, 0, 1), new Date(hoy.getFullYear() - 1, 11, 31)];
  if (k === 'custom') {
    const a = f.desde ? new Date(f.desde + 'T00:00') : new Date(2020, 0, 1);
    const b = f.hasta ? new Date(f.hasta + 'T23:59') : fin;
    return [a, b];
  }
  const n = Number(k);
  if (!n) return null;
  const d = new Date(hoy);
  d.setMonth(d.getMonth() - n);
  return [d, fin];
}

/** Columnas visibles para el tipo elegido. */
export function columnasVisibles(f: FiltrosMovMf): readonly ColumnaMovMf[] {
  const g = grupoDe(f.tipo);
  return COLUMNAS_MOV_MF[g].filter((c) => f.cols[g].has(c.id));
}

/** Movimientos que pasan los filtros, en el orden pedido. */
export function filtrarMovMf(filas: readonly MovimientoMf[], f: FiltrosMovMf, orden: OrdenMovMf): readonly MovimientoMf[] {
  let L = deTipo(filas, f.tipo);
  const R = rangoPeriodo(f);
  if (R) {
    L = L.filter((x) => {
      const d = fechaMov(x.fecha);
      return d >= R[0] && d <= R[1];
    });
  }
  if (f.tipo === 'retiros') {
    const o = f.opcr;
    L = L.filter((x) => o.has('d:' + x.dest) && o.has('m:' + x.metodo) && (!x.banco || o.has('b:' + x.banco)));
  }
  if (esFiltroAporte(f.tipo)) {
    const o = f.opc;
    L = L.filter(
      (x) =>
        (x.cert ? o.has('cert') : o.has('nocert')) &&
        (x.exento ? o.has('exento') : o.has('noexento')) &&
        (x.conting ? o.has('conting') : o.has('noconting')),
    );
  }
  const c = orden.col ? COLUMNAS_MOV_MF[grupoDe(f.tipo)].find((x) => x.id === orden.col) : undefined;
  if (!c) return L;
  const v = (x: MovimientoMf): number | string => {
    if (c.id === 'fecha') return fechaMov(x.fecha).getTime();
    const crudo = (x as unknown as Record<string, unknown>)[c.id];
    if (typeof crudo === 'number') return crudo;
    if (typeof crudo === 'boolean') return +crudo;
    return c.valor(x);
  };
  return [...L].sort((a, b) => {
    const x = v(a);
    const y = v(b);
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es')) * orden.dir;
  });
}

/** Cuántos filtros se apartan de los iniciales (número del botón «Más filtros»). */
export function filtrosActivos(f: FiltrosMovMf): number {
  const g = grupoDe(f.tipo);
  return (
    (f.tipo !== 'todos' ? 1 : 0) +
    (f.periodo !== PERIODO_DEF ? 1 : 0) +
    (esFiltroAporte(f.tipo) && f.opc.size < OPCIONES_APORTE.length ? 1 : 0) +
    (f.tipo === 'retiros' && f.opcr.size < OPCR_TODAS.length ? 1 : 0) +
    (f.cols[g].size < COLUMNAS_MOV_MF[g].length ? 1 : 0)
  );
}

/** Números de la paginación: primeras dos, la última y las vecinas de la actual; `null` marca «...». */
export function paginasVisibles(actual: number, total: number): readonly (number | null)[] {
  const ver = [...new Set([1, 2, total, actual, actual - 1, actual + 1].filter((x) => x >= 1 && x <= total))].sort(
    (a, b) => a - b,
  );
  const r: (number | null)[] = [];
  let prev = 0;
  for (const x of ver) {
    if (x - prev > 1) r.push(null);
    r.push(x);
    prev = x;
  }
  return r;
}

/** Texto separado por tabulaciones (se pega directo en Excel o en un correo). */
export function textoCopiar(
  contrato: string,
  tipo: FiltroTipoMf,
  cols: readonly ColumnaMovMf[],
  filas: readonly MovimientoMf[],
): string {
  const nombre = TIPOS_MOV_MF.find((t) => t.id === tipo)?.nombre ?? '';
  return [
    'Movimientos del contrato #' + contrato + (tipo === 'todos' ? '' : ' · ' + nombre),
    '',
    cols.map((c) => c.titulo).join('\t'),
    ...filas.map((f) => cols.map((c) => c.valor(f) + (c.id === 'tipo' && f.vigente ? ' (vigente)' : '')).join('\t')),
  ].join('\n');
}
