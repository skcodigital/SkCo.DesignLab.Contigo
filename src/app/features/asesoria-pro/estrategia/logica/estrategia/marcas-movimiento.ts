// Las marcas de aportes y retiros sobre las líneas de la gráfica base 100, como las del Monitor del laboratorio de
// Lovable (MarcaMovimiento, BurbujaMovimiento y detalleMovimiento): una marca por portafolio, día y tipo (todos los
// contratos juntos), del tamaño que dejan cuántas hay, y al tocarla una burbuja con el detalle de la transacción. Sin
// dependencias de la interfaz.
import type { MovimientoPortafolio } from '../../interfaces/contigo';
import { fmtFecha } from '../portafolios/formato';

export type TipoMovimiento = MovimientoPortafolio['tipo'];

/** Los tipos que se marcan, en el orden de la leyenda */
export const TIPOS_MOVIMIENTO: readonly TipoMovimiento[] = ['aporte', 'retiro'];

export const ETIQUETA_MOVIMIENTO: Record<TipoMovimiento, string> = {
  aporte: 'Aportes',
  retiro: 'Retiros',
};
export const ETIQUETA_MOVIMIENTO_UNO: Record<TipoMovimiento, string> = {
  aporte: 'Aporte',
  retiro: 'Retiro',
};

/** Los verbos de la burbuja según el tipo */
export const VERBOS_MOVIMIENTO: Record<
  TipoMovimiento,
  { total: string; aqui: string; otras: string; uno: string; todo: string }
> = {
  aporte: {
    total: 'al contrato',
    aqui: 'Compró en este portafolio',
    otras: 'y además compró',
    uno: 'un aporte',
    todo: 'Todo el aporte',
  },
  retiro: {
    total: 'del contrato',
    aqui: 'Vendió de este portafolio',
    otras: 'y además vendió de',
    uno: 'un retiro',
    todo: 'Todo el retiro',
  },
};

export const TEXTOS_MARCAS = {
  /** Encima de los interruptores de la leyenda */
  marcar: 'Marcar en la gráfica',
  /** La segunda frase de la nota de la gráfica cuando hay marcas */
  nota: 'Las marcas son los aportes y retiros del periodo: no mueven la línea. Toca una para ver el detalle.',
  dialogo: 'Detalle del movimiento',
  cerrar: 'Cerrar',
  valorUnidad: 'Valor de unidad ese día',
} as const;

/** «Aporte del 3 nov 2026 en FPV Acciones USA: ver el detalle» (el nombre accesible de la marca) */
export const etiquetaMarca = (tipo: TipoMovimiento, fecha: string, portafolio: string) =>
  `${ETIQUETA_MOVIMIENTO_UNO[tipo]} del ${fmtFecha(fecha)} en ${portafolio}: ver el detalle`;

/** «Marcar aportes» (el interruptor de la leyenda) */
export const etiquetaInterruptor = (tipo: TipoMovimiento) =>
  `Marcar ${ETIQUETA_MOVIMIENTO[tipo].toLowerCase()}`;

/** «Aporte · 3 nov 2026» (el título de la burbuja) */
export const tituloBurbuja = (tipo: TipoMovimiento, fecha: string) =>
  `${ETIQUETA_MOVIMIENTO_UNO[tipo]} · ${fmtFecha(fecha)}`;

export interface TamanoMarca {
  r: number;
  conIcono: boolean;
}

/**
 * El tamaño de las marcas de la gráfica grande (tamanoMarca de Monitor): con hasta 24 marcas (10 en el celular) van
 * con su flecha; con más, un punto pequeño.
 */
export function tamanoMarca(cantidad: number, movil: boolean): TamanoMarca {
  const limite = movil ? 10 : 24;
  if (cantidad > limite) return { r: 3, conIcono: false };
  return { r: movil ? 5.5 : 6.5, conIcono: true };
}

/** El radio del área que se puede tocar: más grande que la marca */
export const radioToque = (r: number) => Math.max(r + 6, 11);

export interface MarcaMovimiento {
  /** «portafolio:fecha:tipo» */
  clave: string;
  id: string;
  fecha: string;
  tipo: TipoMovimiento;
  /** La fila de la gráfica (el día) */
  i: number;
  /** El valor de la línea ese día (base 100) */
  valor: number;
}

/**
 * Las marcas de las líneas visibles: una por portafolio, día y tipo, solo de los tipos encendidos y solo en los días
 * que la línea tiene un punto (un movimiento en un día sin punto no se marca).
 */
export function marcasDe(
  lineas: readonly { id: string; movimientos?: readonly MovimientoPortafolio[] }[],
  filas: readonly Readonly<Record<string, string | number | undefined>>[],
  tipos: ReadonlySet<TipoMovimiento>,
): MarcaMovimiento[] {
  const indice = new Map(filas.map((f, i) => [String(f['fecha']), i]));
  return lineas.flatMap((l) => {
    const vistas = new Set<string>();
    return (l.movimientos ?? []).flatMap((m) => {
      const i = indice.get(m.fecha);
      const valor = i === undefined ? undefined : filas[i]?.[l.id];
      const clave = `${l.id}:${m.fecha}:${m.tipo}`;
      if (!tipos.has(m.tipo) || i === undefined || typeof valor !== 'number' || vistas.has(clave))
        return [];
      vistas.add(clave);
      return [{ clave, id: l.id, fecha: m.fecha, tipo: m.tipo, i, valor }];
    });
  });
}

/** Los tipos que tienen al menos un movimiento en las líneas (los interruptores que se muestran) */
export const tiposPresentes = (
  lineas: readonly { movimientos?: readonly MovimientoPortafolio[] }[],
): TipoMovimiento[] =>
  TIPOS_MOVIMIENTO.filter((t) => lineas.some((l) => l.movimientos?.some((m) => m.tipo === t)));

export interface ParteMovimiento {
  nombre: string;
  monto: number;
  /** Su parte del movimiento del contrato (0 a 1) */
  pct: number;
}

export interface MovimientoEnContrato {
  contrato: string;
  /** Lo de este portafolio */
  monto: number;
  /** Unidades compradas o vendidas; null si falta la de algún movimiento */
  unidades: number | null;
  /** Pesos por unidad (pesos ÷ unidades); null sin unidades */
  valorUnidad: number | null;
  /** Lo del contrato ese día en todos sus portafolios */
  total: number;
  /** La parte de este portafolio en el total */
  pct: number;
  /** Los demás portafolios del mismo movimiento del contrato, de mayor a menor */
  otras: ParteMovimiento[];
}

export interface DetalleMovimiento {
  tipo: TipoMovimiento;
  fecha: string;
  portafolio: string;
  /** El valor de la unidad del portafolio ese día; null si Contigo no lo entregó */
  valorUnidad: number | null;
  /** Uno por contrato, en orden de número */
  contratos: MovimientoEnContrato[];
}

const sumar = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/**
 * El detalle de una marca (movimientoEnPortafolio de Monitor): por cada contrato que movió el portafolio ese día, lo
 * de este portafolio con sus unidades, qué parte fue del movimiento del contrato y en qué otros portafolios fue el
 * resto. `lineas`: todas las de la gráfica (también las ocultas), con su nombre. null si no hubo nada ese día.
 */
export function detalleMovimiento(
  lineas: readonly { id: string; nombre: string; movimientos?: readonly MovimientoPortafolio[] }[],
  id: string,
  fecha: string,
  tipo: TipoMovimiento,
): DetalleMovimiento | null {
  const propia = lineas.find((l) => l.id === id);
  const del = (l: (typeof lineas)[number], contrato?: string) =>
    (l.movimientos ?? []).filter(
      (m) => m.fecha === fecha && m.tipo === tipo && (!contrato || m.contrato === contrato),
    );
  const aqui = propia ? del(propia) : [];
  if (!propia || !aqui.length) return null;
  const contratos = [...new Set(aqui.map((m) => m.contrato))].sort();
  return {
    tipo,
    fecha,
    portafolio: propia.nombre,
    valorUnidad: aqui.find((m) => m.valorUnidad !== null)?.valorUnidad ?? null,
    contratos: contratos.map((contrato) => {
      const propios = del(propia, contrato);
      const monto = sumar(propios.map((m) => m.monto));
      const conUnidades = propios.every((m) => m.unidades !== null);
      const unidades = conUnidades ? sumar(propios.map((m) => m.unidades ?? 0)) : null;
      const demas = lineas
        .filter((l) => l.id !== id)
        .flatMap((l) => {
          const suyo = sumar(del(l, contrato).map((m) => m.monto));
          return suyo > 0 ? [{ nombre: l.nombre, monto: suyo }] : [];
        });
      const total = monto + sumar(demas.map((d) => d.monto));
      const parte = (x: number) => (total > 0 ? x / total : 0);
      return {
        contrato,
        monto,
        unidades,
        valorUnidad: unidades ? monto / unidades : null,
        total,
        pct: parte(monto),
        otras: demas.map((d) => ({ ...d, pct: parte(d.monto) })).sort((a, b) => b.monto - a.monto),
      };
    }),
  };
}

/** Las filas del tooltip para un día: por portafolio visible y tipo, la suma de lo que movió */
export function movimientosDelDia(
  lineas: readonly {
    id: string;
    nombre: string;
    color: string;
    movimientos?: readonly MovimientoPortafolio[];
  }[],
  fecha: string,
  tipos: ReadonlySet<TipoMovimiento>,
): { clave: string; tipo: TipoMovimiento; nombre: string; monto: number }[] {
  return lineas.flatMap((l) =>
    TIPOS_MOVIMIENTO.flatMap((tipo) => {
      if (!tipos.has(tipo)) return [];
      const monto = sumar(
        (l.movimientos ?? [])
          .filter((m) => m.fecha === fecha && m.tipo === tipo)
          .map((m) => m.monto),
      );
      return monto > 0 ? [{ clave: `${l.id}:${tipo}`, tipo, nombre: l.nombre, monto }] : [];
    }),
  );
}

/** Ancho de la burbuja y su margen con los bordes de la gráfica */
const ANCHO_BURBUJA = 300;
const MARGEN_BURBUJA = 6;
/** Separación entre la marca y la burbuja */
const SEPARACION_BURBUJA = 14;

/**
 * Dónde va la burbuja (BurbujaMovimiento de Monitor): centrada en la marca sin pasar de los bordes; debajo si la marca
 * está en la mitad de arriba, encima si está en la de abajo.
 */
export function posicionBurbuja(
  x: number,
  y: number,
  ancho: number,
  alto: number,
): { izq: number; ancho: number; arriba: number | null; abajo: number | null } {
  const a = Math.max(0, Math.min(ANCHO_BURBUJA, ancho - 2 * MARGEN_BURBUJA));
  const izq = Math.max(MARGEN_BURBUJA, Math.min(x - a / 2, ancho - a - MARGEN_BURBUJA));
  return y > alto / 2
    ? { izq, ancho: a, arriba: null, abajo: alto - y + SEPARACION_BURBUJA }
    : { izq, ancho: a, arriba: y + SEPARACION_BURBUJA, abajo: null };
}
