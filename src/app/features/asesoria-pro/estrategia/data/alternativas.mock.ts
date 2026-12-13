// Alternativas del journey: la lista de portafolios Skandia del Fondo Voluntario de Pensión que se pueden elegir (los
// de Óscar, los de las mezclas y otros: renta fija, acciones de Colombia, EE. UU. y el mundo, inmobiliario, liquidez,
// CAT, materias primas y bitcoin) y las seis mezclas Invested con sus pesos sobre esos mismos ids, como los entrega
// Monitor. Los pesos son los del último rebalanceo del Monitor del DesignLab (15 de octubre de 2026).
import { AlternativasEstrategia } from '../interfaces/estrategia';
import { ULTIMO_DIA_HABIL } from './calendario';
import { CATALOGO, nombreCorto, portafolioDe } from './catalogo.mock';
import { MEZCLAS_INVESTED } from './mezclas';

/** Fecha de los pesos de las mezclas (último rebalanceo) */
export const PESOS_MEZCLAS_AL = '2026-10-15';

export function alternativasFicticias(): AlternativasEstrategia {
  return {
    fondos: {
      estado: 'ok',
      datos: CATALOGO.filter((p) => p.alternativa).map((p) => ({
        id: p.id,
        nombre: nombreCorto(p.nombre),
        clasificacion: p.clasificacion,
        perfil: p.perfil,
        ultimoValor: ULTIMO_DIA_HABIL,
      })),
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
