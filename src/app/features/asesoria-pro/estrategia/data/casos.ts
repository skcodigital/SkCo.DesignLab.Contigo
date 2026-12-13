// Los casos del panel «Prototipo» del journey de estrategia: variantes de los datos ficticios de Óscar para revisar el
// diseño en otras situaciones (sin Recomendación Profesional, un solo contrato voluntario, sin fondo voluntario, un
// servicio que no respondió). Como los clientes del prototipo de diseño del laboratorio de Lovable, pero sobre el mismo
// cliente: cada caso transforma las secciones que entrega Contigo y lo demás sale igual. Nada se rellena: lo que el caso
// quita llega «sin-datos» o «error», como llegaría de Contigo.
import type { CatalogoComparables, ContratoContigo } from '../interfaces/contigo';
import type { PerfilEstrategia } from '../interfaces/estrategia';
import type { Seccion } from '../interfaces/seccion';
import { seleccionable } from '../logica/estrategia/contratos';

export type CasoId = 'completo' | 'sin-rp' | 'un-contrato' | 'sin-voluntario' | 'sin-respuesta';

export interface CasoEstrategia {
  id: CasoId;
  /** Qué tiene de particular (como el «titulo» de los clientes del prototipo de Lovable) */
  titulo: string;
  /** Qué se ve con él */
  muestra: string;
}

export const CASO_INICIAL: CasoId = 'completo';

export const CASOS_ESTRATEGIA: readonly CasoEstrategia[] = [
  {
    id: 'completo',
    titulo: 'Varios contratos y Recomendación Profesional',
    muestra:
      'Cuatro contratos voluntarios con la pensión obligatoria y las cesantías de contexto. La última Recomendación Profesional asignó la mezcla Paciente.',
  },
  {
    id: 'sin-rp',
    titulo: 'Sin Recomendación Profesional',
    muestra:
      'La Estrategia Invested sale del perfil de los contratos y una decisión que cambia la asignación queda pendiente de Recomendación Profesional.',
  },
  {
    id: 'un-contrato',
    titulo: 'Un solo contrato voluntario',
    muestra: 'Solo «Mi ahorro», con la pensión obligatoria y las cesantías de contexto.',
  },
  {
    id: 'sin-voluntario',
    titulo: 'Sin fondo voluntario',
    muestra:
      'Solo pensión obligatoria y cesantías: se ven, pero no hay contratos para llevar a la conversación.',
  },
  {
    id: 'sin-respuesta',
    titulo: 'Un servicio no respondió',
    muestra:
      'Contigo no entregó las Recomendaciones Profesionales ni los indicadores de mercado: cada parte dice qué falta y de dónde.',
  },
];

export const esCaso = (v: unknown): v is CasoId => CASOS_ESTRATEGIA.some((c) => c.id === v);

/** El mensaje de un servicio que no respondió (como lo dice el laboratorio de Lovable) */
const NO_RESPONDIO = 'Contigo no respondió a tiempo';

/** Los contratos que deja cada caso (null: todos) */
function contratosDelCaso(caso: CasoId, lista: readonly ContratoContigo[]): Set<string> | null {
  if (caso === 'un-contrato') {
    const primero = lista.find((c) => seleccionable(c.producto));
    return new Set(
      lista.filter((c) => !seleccionable(c.producto) || c === primero).map((c) => c.numero),
    );
  }
  if (caso === 'sin-voluntario')
    return new Set(lista.filter((c) => !seleccionable(c.producto)).map((c) => c.numero));
  return null;
}

/** La lista de contratos de Contigo en el caso */
export function contratosDeCaso(
  caso: CasoId,
  s: Seccion<ContratoContigo[]>,
): Seccion<ContratoContigo[]> {
  if (s.estado !== 'ok') return s;
  const quedan = contratosDelCaso(caso, s.datos);
  return quedan ? { ...s, datos: s.datos.filter((c) => quedan.has(c.numero)) } : s;
}

/** El perfil por contrato y las Recomendaciones Profesionales en el caso */
export function perfilDeCaso(
  caso: CasoId,
  perfil: PerfilEstrategia,
  contratos: Seccion<ContratoContigo[]>,
): PerfilEstrategia {
  const lista = contratos.estado === 'ok' ? contratos.datos : [];
  const quedan = new Set(lista.map((c) => c.numero));
  const porContrato: PerfilEstrategia['contratos'] =
    perfil.contratos.estado === 'ok'
      ? { ...perfil.contratos, datos: perfil.contratos.datos.filter((c) => quedan.has(c.numero)) }
      : perfil.contratos;
  if (caso === 'sin-rp' || caso === 'sin-voluntario')
    return {
      contratos: porContrato,
      recomendaciones: { estado: 'sin-datos' },
      ultima: { estado: 'sin-datos' },
    };
  if (caso === 'sin-respuesta')
    return {
      contratos: porContrato,
      recomendaciones: {
        estado: 'error',
        mensaje: NO_RESPONDIO,
        servicio: 'Recomendaciones Profesionales',
      },
      ultima: { estado: 'error', mensaje: NO_RESPONDIO, servicio: 'Recomendaciones Profesionales' },
    };
  return { ...perfil, contratos: porContrato };
}

/** Los indicadores, mercados, CDTs y mezclas con que se compara, en el caso */
export function comparablesDeCaso(caso: CasoId, c: CatalogoComparables): CatalogoComparables {
  if (caso !== 'sin-respuesta') return c;
  return {
    ...c,
    mercados: { estado: 'error', mensaje: NO_RESPONDIO, servicio: 'barra de mercados de Monitor' },
  };
}
