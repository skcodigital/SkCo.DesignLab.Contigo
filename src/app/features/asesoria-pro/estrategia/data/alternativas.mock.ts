// Alternativas del journey: el catálogo de portafolios Skandia (los de Óscar, los de las mezclas y otros: renta fija,
// acciones de Colombia, EE. UU. y el mundo, inmobiliario, liquidez, CAT, materias primas y bitcoin; de él, la regla de
// principales.ts saca los que se pueden agregar) y las seis mezclas Invested con sus pesos sobre esos mismos ids, como
// los entrega Monitor. Los pesos son los del último rebalanceo del Monitor del DesignLab (15 de octubre de 2026).
import { AlternativasEstrategia, FondoSkandia } from '../interfaces/estrategia';
import { ULTIMO_DIA_HABIL } from './calendario';
import { CATALOGO, nombreCorto, portafolioDe } from './catalogo.mock';
import { MEZCLAS_INVESTED } from './mezclas';

/** Fecha de los pesos de las mezclas (último rebalanceo) */
export const PESOS_MEZCLAS_AL = '2026-10-15';

/**
 * Portafolios del catálogo de Contigo que el DesignLab no simula (sin serie ni ficha), como llegan en la lista: uno sin
 * clasificación ni perfil y con el último valor de unidad de hace más de un año. La regla no lo ofrece para agregar
 * (principales.ts). Ficticio.
 */
const SIN_SIMULAR: readonly FondoSkandia[] = [
  {
    id: 'SKRF19',
    nombre: 'FPV Renta Fija Plazo 2019',
    clasificacion: 'Sin clasificación',
    perfil: 'NA',
    ultimoValor: '2025-06-30',
  },
];

/**
 * Todo el catálogo, como lo entrega Contigo: también la pensión obligatoria, las cesantías y lo que no tiene
 * clasificación. Qué se puede agregar a la estrategia lo decide la regla de principales.ts, no esta lista.
 */
export function alternativasFicticias(): AlternativasEstrategia {
  return {
    fondos: {
      estado: 'ok',
      datos: [
        ...CATALOGO.map((p) => ({
          id: p.id,
          nombre: nombreCorto(p.nombre),
          clasificacion: p.clasificacion,
          perfil: p.perfil,
          ultimoValor: ULTIMO_DIA_HABIL,
        })),
        ...SIN_SIMULAR,
      ],
    },
    mezclas: {
      estado: 'ok',
      datos: MEZCLAS_INVESTED.map((m) => ({
        id: m.id,
        nombre: m.nombre,
        pesos: {
          estado: 'ok',
          datos: m.pesos.map(([id, pct]) => {
            const p = portafolioDe(id);
            return { id: p ? p.id : null, nombre: p ? nombreCorto(p.nombre) : id, pct };
          }),
        },
      })),
    },
    pesosAl: PESOS_MEZCLAS_AL,
  };
}
