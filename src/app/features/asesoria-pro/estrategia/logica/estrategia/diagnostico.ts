// El diagnóstico del portafolio del cliente, compartido por las partes Portafolio, Alternativas y Conversación: sus
// posiciones, las fichas guardadas de sus portafolios, la composición por dimensión, la concentración y la exposición
// que relaciona el mercado. Todo determinístico y con los mismos datos en las tres partes. Es la parte de cálculo de
// useDiagnostico de Wealth Navigator como función pura.
import { composicionCliente } from '../portafolios/composicion-cliente';
import { concentracionDe, type Concentracion } from './concentracion';
import { deLosContratos } from './contratos';
import type { FichasDe, PosicionesCliente } from './datos';
import { contratosParaComposicion } from './posiciones';
import type { ExposicionCliente } from './relacion-mercado';
import { monedaExtranjera, repartoDeComposicion, type Reparto } from './reparto';

export interface Diagnostico {
  pos: PosicionesCliente;
  fichas: FichasDe;
  clase: Reparto;
  calidad: Reparto;
  zona: Reparto;
  moneda: Reparto;
  concentracion: Concentracion;
  exposicion: ExposicionCliente | null;
  cortes: { desde: string; hasta: string } | null;
  /** Portafolios con saldo sin ficha guardada */
  sinFicha: { id: string; nombre: string }[];
}

export function exposicionDe(
  clase: Reparto,
  zona: Reparto,
  moneda: Reparto,
): ExposicionCliente | null {
  if (clase.sinDato >= 99.99) return null;
  const p = clase.partes;
  return {
    rentaVariableInternacional: p['rv-internacional'] ?? 0,
    accionesColombia: p['rv-local'] ?? 0,
    rentaFijaLocal: (p['rf-publica'] ?? 0) + (p['rf-privada'] ?? 0) + (p['rf-local'] ?? 0),
    rentaFijaInternacional: p['rf-internacional'] ?? 0,
    exterior: zona.partes['internacional'] ?? 0,
    // Con la moneda de menos de la mitad del saldo (solo la traen los informes mensuales), se usa el exterior
    monedaExtranjera: moneda.sinDato >= 50 ? null : monedaExtranjera(moneda),
  };
}

/** Los portafolios del cliente cuyas fichas se piden: todos (no cambian al cambiar la selección de contratos) */
export const idsDiagnostico = (todas: Pick<PosicionesCliente, 'posiciones'>) => [
  ...new Set(todas.posiciones.map((p) => p.portafolio)),
];

/**
 * El diagnóstico (useDiagnostico). `todas`: las posiciones de todos los contratos (posicionesClienteDe); `fichas`: las
 * fichas guardadas de sus portafolios (fichasDe con idsDiagnostico); `contratos`: los marcados para la conversación
 * (seleccionContratosDe; null o ausente: todos). Las cifras salen solo de los marcados.
 */
export function diagnosticoDe(
  todas: PosicionesCliente,
  fichas: FichasDe,
  contratos?: readonly string[] | null,
): Diagnostico {
  const pos: PosicionesCliente = {
    ...todas,
    posiciones: deLosContratos(todas.posiciones, contratos ?? null),
  };
  const marcados = [...new Set(pos.posiciones.map((p) => p.portafolio))];
  // Las fichas guardadas van por id en mayúsculas
  const posiciones = pos.posiciones.map((p) => ({
    ...p,
    portafolio: p.portafolio.toUpperCase(),
  }));
  const paraComposicion = contratosParaComposicion(posiciones);
  const de = (d: 'clase' | 'calidad' | 'zona' | 'moneda') =>
    repartoDeComposicion(composicionCliente(paraComposicion, fichas.analizadas, d));
  const clase = de('clase');
  const zona = de('zona');
  const moneda = de('moneda');
  const principales = new Map([...fichas.fichas].map(([id, f]) => [id, f.principales]));
  const cortes = [...fichas.analizadas.values()].map((f) => f.corte).sort();
  const nombres = new Map(pos.posiciones.map((p) => [p.portafolio.toUpperCase(), p.nombre]));
  return {
    pos,
    fichas,
    clase,
    calidad: de('calidad'),
    zona,
    moneda,
    concentracion: concentracionDe(posiciones, principales),
    exposicion: exposicionDe(clase, zona, moneda),
    cortes: cortes.length ? { desde: cortes[0]!, hasta: cortes[cortes.length - 1]! } : null,
    sinFicha: marcados
      .filter((id) => !fichas.analizadas.has(id.toUpperCase()))
      .map((id) => ({ id, nombre: nombres.get(id.toUpperCase()) ?? id })),
  };
}
