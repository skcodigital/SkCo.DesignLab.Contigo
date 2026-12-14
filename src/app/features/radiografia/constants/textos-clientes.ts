// Textos que arma el TS en Clientes, Equipo asignado y Plan corporativo (cambian con el ámbito o el dato).
import { DatosAmbito } from '@features/radiografia/interfaces/clientes';
import { Ambito, ParteTexto } from '@features/radiografia/interfaces/radiografia';
import { signo } from '@features/radiografia/utils/formato';

export const TEXTOS_CLIENTES = {
  evolSub: {
    skandia: 'Clientes nuevos y perdidos por año en la empresa',
    agencia: 'Clientes nuevos y perdidos por año, Agencia Norte (FP Asignado y demás asesores)',
  },
  /** «Distribución de 412 clientes de Skandia en la empresa, según sus productos» (con selector Skandia / Agencia) */
  prodSub: (a: Ambito, d: DatosAmbito): string => distribucion(d.total, 'sus productos', a),
  segSub: (a: Ambito, d: DatosAmbito): string => distribucion(d.total, 'su segmento', a),
  edadSub: (a: Ambito, d: DatosAmbito): string => distribucion(d.total, 'su edad', a),
  aria1p: {
    director: '1 producto (1P): ver los clientes monoproducto de tu agencia',
    dueno: '1 producto (1P): ver tus clientes monoproducto',
    fp: '1 producto (1P): ver tu cliente monoproducto',
  },
  tip: {
    clientesActivos: 'Clientes activos',
    productosPorCliente: 'Productos por cliente',
    clientesPorSegmento: 'Clientes por segmento',
    saldoAdministrado: 'Saldo administrado',
    clientesNuevos: 'Clientes nuevos',
    clientesPerdidos: 'Clientes perdidos',
    aportes: 'Aportes',
    retiros: 'Retiros',
  },
  netoAlerta: 'Alerta: perdió más clientes de los que trajo',
} as const;

/** Nombre del ámbito en la alerta de Evolución: el mismo que muestra el selector. */
const NOMBRE_SELECTOR: Readonly<Record<Ambito, string>> = { skandia: 'Skandia', agencia: 'Agencia Norte' };

/**
 * Subtítulo de las gráficas de Clientes: «Distribución de N cliente(s) [de Skandia | de Agencia X] en la empresa, según …».
 * Sin ámbito (vistas sin selector) no nombra a quién pertenecen.
 */
export function distribucion(total: number, criterio: string, a?: Ambito): string {
  const de = a ? ` de ${NOMBRE_SELECTOR[a]}` : '';
  return `Distribución de ${total} ${total === 1 ? 'cliente' : 'clientes'}${de} en la empresa, según ${criterio}`;
}

/**
 * Alerta bajo "Evolución de clientes": la misma frase para los dos ámbitos, con el nombre del selector.
 * «En 2026, Skandia ganó 12 clientes y perdió 11. El neto se desacelera: +13 en 2024, +7 en 2025 y +1 en 2026.»
 */
export function alertaEvolucion(a: Ambito, d: DatosAmbito): readonly ParteTexto[] {
  const netos = d.evol.map((e) => e.nuevos - e.perdidos);
  const neto = netos.map(signo);
  const e3 = d.evol[2];
  const clientes = (n: number) => `${n} ${n === 1 ? 'cliente' : 'clientes'}`;
  const desacelera = netos.every((n, i) => i === 0 || n < netos[i - 1]);
  return [
    { t: 'En 2026, ' },
    { t: `${NOMBRE_SELECTOR[a]} ganó ${clientes(e3.nuevos)} y perdió ${e3.perdidos}.`, b: true },
    { t: ` ${desacelera ? 'El neto se desacelera' : 'El neto'}: ${neto[0]} en 2024, ${neto[1]} en 2025 y ${neto[2]} en 2026.` },
  ];
}

/** Alerta bajo "Productos por cliente" según el ámbito (92 monoproducto son del FP Asignado). */
export function alertaProductos(a: Ambito, d: DatosAmbito, delFp: number): readonly ParteTexto[] {
  const mono = d.prod[0];
  return a === 'skandia'
    ? [
        { t: `${mono} clientes monoproducto`, b: true },
        {
          t: ` son la vía rápida: ya confían en Skandia, les falta el segundo producto. ${delFp} son del FP Asignado; los otros ${mono - delFp} los atienden otros asesores.`,
        },
      ]
    : [
        { t: `${mono} clientes monoproducto`, b: true },
        {
          t: ` de Agencia Norte son la vía rápida: ya confían en Skandia, les falta el segundo producto. ${delFp} son del FP Asignado y ${mono - delFp} de los demás asesores de la agencia.`,
        },
      ];
}
