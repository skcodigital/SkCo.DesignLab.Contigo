// Qué indicadores de mercado se relacionan con lo que tiene el cliente: reglas visibles de exposición → indicador (por
// ejemplo, renta variable internacional → S&P 500 y NASDAQ). Es una relación por exposición, no una causa: no explica
// por qué se movió un portafolio ni anticipa nada. Sin dependencias de la interfaz.

/** Códigos de los indicadores de la barra de mercados de Monitor */
export type CodigoMercado = 'COLCAP' | 'NASDAQ' | 'SP500' | 'DXY' | 'TRM' | 'WTI' | 'US10Y' | 'DTF';

export interface ExposicionCliente {
  /** % del saldo con el dato, cada uno */
  rentaVariableInternacional: number;
  accionesColombia: number;
  rentaFijaLocal: number;
  rentaFijaInternacional: number;
  exterior: number;
  /** null: sin el dato de moneda */
  monedaExtranjera: number | null;
}

export interface RelacionMercado {
  indicador: CodigoMercado;
  /** La exposición que lo relaciona, en una frase */
  razon: string;
  pct: number;
}

/** Desde qué % de exposición se relaciona un indicador */
export const UMBRAL_RELACION = 5;

const fmt = (v: number) => `${Math.round(v)} %`;

export function relacionesMercado(e: ExposicionCliente): RelacionMercado[] {
  const r: RelacionMercado[] = [];
  const si = (cond: boolean, indicadores: CodigoMercado[], razon: string, pct: number) => {
    if (cond) for (const indicador of indicadores) r.push({ indicador, razon, pct });
  };
  si(
    e.rentaVariableInternacional >= UMBRAL_RELACION,
    ['SP500', 'NASDAQ'],
    `El ${fmt(e.rentaVariableInternacional)} está en renta variable internacional`,
    e.rentaVariableInternacional,
  );
  si(
    e.accionesColombia >= UMBRAL_RELACION,
    ['COLCAP'],
    `El ${fmt(e.accionesColombia)} está en acciones de Colombia`,
    e.accionesColombia,
  );
  const enDolares = e.monedaExtranjera ?? e.exterior;
  si(
    enDolares >= UMBRAL_RELACION,
    ['TRM', 'DXY'],
    e.monedaExtranjera !== null
      ? `El ${fmt(e.monedaExtranjera)} está en monedas distintas al peso`
      : `El ${fmt(e.exterior)} está en el exterior`,
    enDolares,
  );
  si(
    e.rentaFijaLocal >= UMBRAL_RELACION,
    ['DTF'],
    `El ${fmt(e.rentaFijaLocal)} está en renta fija colombiana`,
    e.rentaFijaLocal,
  );
  si(
    e.rentaFijaInternacional >= UMBRAL_RELACION,
    ['US10Y'],
    `El ${fmt(e.rentaFijaInternacional)} está en renta fija internacional`,
    e.rentaFijaInternacional,
  );
  // Un indicador una vez, con su exposición mayor
  const por = new Map<CodigoMercado, RelacionMercado>();
  for (const x of r)
    if (!por.has(x.indicador) || por.get(x.indicador)!.pct < x.pct) por.set(x.indicador, x);
  return [...por.values()].sort((a, b) => b.pct - a.pct);
}

/** El código de un indicador de la barra de mercados a partir del id del comparable («mer:SP500») */
export function codigoDeComparable(id: string): CodigoMercado | null {
  const c = id
    .replace(/^mer:/i, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  const conocidos: CodigoMercado[] = [
    'COLCAP',
    'NASDAQ',
    'SP500',
    'DXY',
    'TRM',
    'WTI',
    'US10Y',
    'DTF',
  ];
  return conocidos.find((k) => c === k || c.startsWith(k)) ?? null;
}
