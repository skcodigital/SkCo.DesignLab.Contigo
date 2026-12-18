// Lógica de la parte «Conversación» del journey de estrategia (ParteConversacion de Wealth Navigator): las claves para
// preparar la conversación, armadas con reglas visibles sobre los datos de las otras partes (claves.ts), cada una con su
// fuente, su fecha y si es un dato o una interpretación. El asesor marca las que lleva a la conversación. No es un guion
// de venta ni una recomendación. Sin la plantilla.
import type { PerfilEstrategia } from '../../interfaces/estrategia';
import type { ValorAlternativas, ValorCliente, ValorConversacion } from '../../interfaces/valores';
import { fmtFecha } from '../portafolios/formato';
import type { DatosAlternativas } from './alternativas';
import { clavesDe, TITULO_TIPO, UMBRALES_CLAVES, type Clave, type TipoClave } from './claves';
import { refMezcla } from './comparador';
import { lineaAlternativas } from './parte-alternativas';
import { perfilNormalizado, type PerfilNormalizado } from './referencia-invested';

export type { ValorConversacion };

/** El orden de los grupos de claves */
export const ORDEN_TIPOS_CLAVE: readonly TipoClave[] = [
  'hallazgo',
  'diferencia',
  'riesgo',
  'confirmar',
  'pregunta',
  'alternativa',
];

/** Las claves con los datos de las otras partes */
export function clavesConversacion(e: {
  d: Pick<DatosAlternativas, 'diagnostico' | 'referencia' | 'alternativa' | 'datos'>;
  perfil: PerfilEstrategia | null | undefined;
  cliente: Partial<ValorCliente>;
  alternativas: Partial<ValorAlternativas>;
}): Clave[] {
  const { d, perfil, cliente, alternativas } = e;
  const dg = d.diagnostico;
  const contratos = perfil?.contratos.estado === 'ok' ? perfil.contratos.datos : [];
  const horizonte =
    contratos.find((c) => c.horizonte)?.horizonte ??
    (perfil?.ultima.estado === 'ok' ? perfil.ultima.datos.plazo : null);
  const referencia = (d.referencia?.mezclas ?? []).flatMap((id) => {
    const a = d.alternativa(refMezcla(id));
    return a && a.clase.sinDato < 99.99
      ? [{ nombre: a.nombre, clase: a.clase, fecha: d.datos?.pesosAl ?? '' }]
      : [];
  });
  return clavesDe({
    fechaSaldos: dg.pos.hasta,
    concentracion: dg.concentracion,
    clase: dg.clase,
    zona: dg.zona,
    moneda: dg.moneda,
    cortes: dg.cortes,
    // El perfil registrado en sus contratos (no el de la Recomendación Profesional): es el que se confirma
    perfiles: [
      ...new Set(
        contratos
          .map((c) => perfilNormalizado(c.perfil))
          .filter((p): p is PerfilNormalizado => !!p),
      ),
    ],
    horizonte,
    referencia,
    // Lo que el asesor dejó armado en Alternativas (Invested o autogestión)
    evaluadas: [lineaAlternativas(alternativas)].filter((x): x is string => !!x),
    confirmados: cliente.confirmados ?? [],
  });
}

/** Las claves de cada tipo, en el orden de la parte; sin los tipos que no tienen claves */
export const gruposDeClaves = (claves: readonly Clave[]) =>
  ORDEN_TIPOS_CLAVE.map((tipo) => ({
    tipo,
    titulo: TITULO_TIPO[tipo],
    claves: claves.filter((k) => k.tipo === tipo),
  })).filter((g) => g.claves.length > 0);

/** Marca o desmarca una clave */
export function alternarUsada(usadas: readonly string[] | undefined, id: string): string[] {
  const s = new Set(usadas ?? []);
  if (s.has(id)) s.delete(id);
  else s.add(id);
  return [...s];
}

export const PREPARANDO_CLAVES = 'Preparando las claves con los datos del cliente…';
export const TITULO_CLAVES = 'Claves para la conversación';
export const AYUDA_CLAVES = `Salen de reglas visibles sobre los datos de las otras partes (por ejemplo, un portafolio con el ${UMBRALES_CLAVES.portafolioMayor} % o más del saldo). Marca las que vas a llevar. Preparan la conversación; no son una recomendación personalizada.`;
export const TITULO_NOTAS_CONVERSACION = 'Tus notas para la conversación';
export const ARIA_NOTAS_CONVERSACION = 'Notas para la conversación';
export const MAX_NOTAS_CONVERSACION = 1200;

export const ariaClave = (k: Pick<Clave, 'texto'>) => `Llevar a la conversación: ${k.texto}`;

/** La etiqueta de una clave: «Interpretación» (tono aviso) o «Dato» (tono neutro) */
export const etiquetaClave = (k: Pick<Clave, 'naturaleza'>) =>
  k.naturaleza === 'interpretacion'
    ? { texto: 'Interpretación', tono: 'aviso' as const }
    : { texto: 'Dato', tono: 'neutro' as const };

/** « · 12 nov 2026» con las fechas ISO de la clave escritas para leer; vacío sin fecha */
export const fechaClave = (k: Pick<Clave, 'fecha'>) =>
  k.fecha ? ` · ${k.fecha.replace(/\d{4}-\d{2}-\d{2}/g, (f) => fmtFecha(f))}` : '';
