// Las alternativas del journey de estrategia con su composición, listas para comparar y simular: el cliente hoy (solo
// sus contratos de pensión voluntaria y FIC, donde se exploran alternativas), las mezclas Invested (pesos al último
// rebalanceo por la ficha de cada portafolio) y los portafolios Skandia (su ficha guardada). Es la parte de cálculo de
// useAlternativas de Wealth Navigator como función pura.
import type {
  AlternativasEstrategia,
  FondoSkandia,
  MezclaInvested,
  PerfilEstrategia,
} from '../../interfaces/estrategia';
import type { FichaTecnica } from '../../interfaces/ficha-tecnica';
import { composicionCliente, type FichaAnalizada } from '../portafolios/composicion-cliente';
import {
  REF_CLIENTE,
  refMezcla,
  refPortafolio,
  type Alternativa,
  type RefAlternativa,
} from './comparador';
import type { FichasDe } from './datos';
import type { Diagnostico } from './diagnostico';
import { contratosParaComposicion, esVoluntario } from './posiciones';
import { referenciaInvested, type ReferenciaInvested } from './referencia-invested';
import {
  REPARTO_VACIO,
  repartoDeComposicion,
  repartoDeMezcla,
  repartoDePortafolio,
} from './reparto';

export const ETIQUETA_INVESTED = 'Estrategia Invested de Skandia';

export interface DatosAlternativas {
  diagnostico: Diagnostico;
  datos: AlternativasEstrategia | null;
  fondos: FondoSkandia[];
  mezclas: MezclaInvested[];
  referencia: ReferenciaInvested | null;
  fichas: FichasDe;
  /** La alternativa de una referencia, con su composición */
  alternativa: (ref: RefAlternativa) => Alternativa | null;
  /** Las fichas guardadas leídas de los portafolios del cliente, de los Skandia y de las mezclas (id en mayúsculas) */
  analizadas: ReadonlyMap<string, FichaAnalizada>;
}

/** Los portafolios Skandia y los de las mezclas, cuyas fichas se piden (las del cliente ya están en el diagnóstico) */
export function idsAlternativas(datos: AlternativasEstrategia | null): string[] {
  const fondos = datos?.fondos.estado === 'ok' ? datos.fondos.datos : [];
  const mezclas = datos?.mezclas.estado === 'ok' ? datos.mezclas.datos : [];
  return [
    ...new Set([
      ...fondos.map((f) => f.id),
      ...mezclas.flatMap((m) =>
        m.pesos.estado === 'ok' ? m.pesos.datos.flatMap((p) => (p.id ? [p.id] : [])) : [],
      ),
    ]),
  ];
}

/**
 * Las alternativas (useAlternativas). `diagnostico`: el de los contratos marcados (diagnosticoDe); `datos`: el catálogo
 * de portafolios y mezclas de Contigo (null si no llegó); `perfil`: el perfil y las recomendaciones del cliente (null
 * si no llegó); `fichas`: las fichas guardadas de idsAlternativas (fichasDe); `contratos`: los marcados (el cliente hoy
 * es solo lo voluntario de esos contratos).
 */
export function alternativasDe(e: {
  diagnostico: Diagnostico;
  datos: AlternativasEstrategia | null;
  perfil: PerfilEstrategia | null;
  fichas: FichasDe;
  contratos?: readonly string[] | null;
}): DatosAlternativas {
  const { diagnostico, datos, perfil, fichas, contratos } = e;
  const fondos = datos?.fondos.estado === 'ok' ? datos.fondos.datos : [];
  const mezclas = datos?.mezclas.estado === 'ok' ? datos.mezclas.datos : [];
  const referencia =
    perfil && mezclas.length
      ? referenciaInvested({
          ultima: perfil.ultima.estado === 'ok' ? perfil.ultima.datos : null,
          // Sin Recomendación Profesional, el perfil de los contratos marcados
          contratos:
            perfil.contratos.estado === 'ok'
              ? perfil.contratos.datos.filter((c) => !contratos || contratos.includes(c.numero))
              : [],
          mezclas,
        })
      : null;

  const todas = new Map([...diagnostico.fichas.analizadas, ...fichas.analizadas]);
  const fichasTodas = new Map<string, FichaTecnica & { corte: string }>([
    ...diagnostico.fichas.fichas,
    ...fichas.fichas,
  ]);
  const cache = new Map<string, Alternativa | null>();
  const alternativa = (ref: RefAlternativa): Alternativa | null => {
    if (cache.has(ref)) return cache.get(ref) ?? null;
    let a: Alternativa | null = null;
    if (ref === REF_CLIENTE) {
      const vol = diagnostico.pos.posiciones
        .filter((p) => esVoluntario(p.producto))
        .map((p) => ({ ...p, portafolio: p.portafolio.toUpperCase() }));
      const paraComposicion = contratosParaComposicion(vol);
      const de = (d: 'clase' | 'zona' | 'moneda') =>
        vol.length
          ? repartoDeComposicion(composicionCliente(paraComposicion, todas, d))
          : REPARTO_VACIO;
      a = {
        ref,
        nombre: 'Su portafolio hoy (voluntario)',
        etiqueta: null,
        clase: de('clase'),
        zona: de('zona'),
        moneda: de('moneda'),
        ficha: null,
      };
    } else if (ref.startsWith('mezcla:')) {
      const m = mezclas.find((x) => refMezcla(x.id) === ref);
      if (m) {
        const pesos = m.pesos.estado === 'ok' ? m.pesos.datos : [];
        a = {
          ref,
          nombre: m.nombre,
          etiqueta: ETIQUETA_INVESTED,
          clase: pesos.length ? repartoDeMezcla(pesos, todas, 'clase') : REPARTO_VACIO,
          zona: pesos.length ? repartoDeMezcla(pesos, todas, 'zona') : REPARTO_VACIO,
          moneda: pesos.length ? repartoDeMezcla(pesos, todas, 'moneda') : REPARTO_VACIO,
          ficha: null,
        };
      }
    } else {
      const f = fondos.find((x) => refPortafolio(x.id) === ref);
      const id = ref.slice('portafolio:'.length);
      if (f || fichasTodas.has(id))
        a = {
          ref,
          nombre: f?.nombre ?? fichasTodas.get(id)?.nombre ?? id,
          etiqueta: null,
          clase: repartoDePortafolio(id, todas, 'clase'),
          zona: repartoDePortafolio(id, todas, 'zona'),
          moneda: repartoDePortafolio(id, todas, 'moneda'),
          ficha: fichasTodas.get(id) ?? null,
        };
    }
    cache.set(ref, a);
    return a;
  };

  return {
    diagnostico,
    datos,
    fondos,
    mezclas,
    referencia,
    fichas,
    alternativa,
    analizadas: todas,
  };
}
