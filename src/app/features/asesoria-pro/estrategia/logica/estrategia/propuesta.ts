// La propuesta de Alternativas (1 de diciembre de 2026), como en «Gestión de portafolios» del portal de clientes: el
// camino (Estrategia Invested o autogestión de sólo ejecución) y, en autogestión, el tipo de gestión y los portafolios
// con sus porcentajes. Calcula los pesos con que se arma la composición y la gráfica histórica:
// - total: la propuesta reemplaza toda la distribución de los contratos marcados;
// - parcial: un portafolio de hoy se reparte según la propuesta y los demás quedan igual;
// - aportes futuros: la propuesta es la distribución de los próximos aportes; lo que ya tiene no cambia.
// No es una recomendación ni una orden: es una distribución hipotética para la conversación. Sin dependencias de la
// interfaz.

export type Camino = 'invested' | 'autogestion';
export type TipoGestion = 'total' | 'parcial' | 'aportes';

export const TIPOS_GESTION: readonly { id: TipoGestion; nombre: string; texto: string }[] = [
  // Parcial primero: es la que más usan los asesores (testeos 15 y 16-dic-2026)
  {
    id: 'parcial',
    nombre: 'Gestión parcial',
    texto: 'Rebalancea uno de sus portafolios sin cambiar los demás.',
  },
  {
    id: 'total',
    nombre: 'Gestión total',
    texto:
      'Cambia la distribución de todo lo que tiene en el contrato elegido: un rebalanceo de todos sus portafolios.',
  },
  {
    id: 'aportes',
    nombre: 'Gestión de aportes futuros',
    texto: 'Cambia la distribución de sus próximos aportes, sin tocar lo que ya tiene invertido.',
  },
];

/** Porcentajes por portafolio (id en mayúsculas) */
export type Pesos = Record<string, number>;

const TOLERANCIA = 0.01;

export const sumaPesos = (p: Pesos) => Object.values(p).reduce((t, v) => t + v, 0);

/** Los porcentajes suman 100 y ninguno es negativo */
export const pesosValidos = (p: Pesos) =>
  Object.keys(p).length > 0 &&
  Object.values(p).every((v) => Number.isFinite(v) && v >= 0) &&
  Math.abs(sumaPesos(p) - 100) < TOLERANCIA;

/** La distribución de hoy: el peso de cada portafolio en el saldo de los contratos marcados */
export function pesosDeSaldos(posiciones: readonly { portafolio: string; saldo: number }[]): Pesos {
  const total = posiciones.reduce((t, p) => t + p.saldo, 0);
  if (!(total > 0)) return {};
  const pesos: Pesos = {};
  for (const p of posiciones) {
    const id = p.portafolio.toUpperCase();
    pesos[id] = (pesos[id] ?? 0) + (p.saldo / total) * 100;
  }
  return pesos;
}

/**
 * Porcentajes enteros que suman 100, por residuos mayores: cada uno baja a su entero y los puntos que faltan van a los
 * de mayor fracción (ninguno se aleja más de un punto de su valor); sin partes de 0
 */
export function redondear(p: Pesos): Pesos {
  const entradas = Object.entries(p).filter(([, v]) => v > 0);
  const total = entradas.reduce((t, [, v]) => t + v, 0);
  if (!(total > 0)) return {};
  const escalados = entradas.map(([id, v]) => {
    const x = (v / total) * 100;
    return { id, entero: Math.floor(x), fraccion: x - Math.floor(x) };
  });
  let faltan = 100 - escalados.reduce((t, e) => t + e.entero, 0);
  for (const e of [...escalados].sort((a, b) => b.fraccion - a.fraccion)) {
    if (faltan <= 0) break;
    e.entero += 1;
    faltan -= 1;
  }
  return Object.fromEntries(escalados.filter((e) => e.entero > 0).map((e) => [e.id, e.entero]));
}

/** Reparte 100 en partes iguales (el primero se queda con el sobrante del redondeo) */
export function partesIguales(ids: readonly string[]): Pesos {
  if (!ids.length) return {};
  const base = Math.floor(100 / ids.length);
  return Object.fromEntries(
    ids.map((id, i) => [id, i === 0 ? 100 - base * (ids.length - 1) : base]),
  );
}

/**
 * Los pesos sobre el saldo con que queda el cliente según el tipo de gestión. En aportes futuros devuelve la
 * distribución de hoy (lo invertido no cambia: la propuesta es la de los aportes, ver `pesosDeAportes`)
 */
export function pesosResultantes(
  tipo: TipoGestion,
  hoy: Pesos,
  propuesta: Pesos,
  portafolioParcial: string | null,
): Pesos | null {
  if (!pesosValidos(propuesta)) return null;
  if (tipo === 'total') return { ...propuesta };
  if (tipo === 'aportes') return { ...hoy };
  const id = portafolioParcial?.toUpperCase() ?? null;
  const peso = id ? (hoy[id] ?? 0) : 0;
  if (!id || !(peso > 0)) return null;
  const r: Pesos = { ...hoy };
  delete r[id];
  for (const [p, v] of Object.entries(propuesta)) r[p] = (r[p] ?? 0) + (v * peso) / 100;
  return r;
}

/** En gestión de aportes futuros, la distribución de los próximos aportes */
export const pesosDeAportes = (propuesta: Pesos): Pesos | null =>
  pesosValidos(propuesta) ? { ...propuesta } : null;
