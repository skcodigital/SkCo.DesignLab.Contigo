// Claves para la conversación: hallazgos, diferencias con la referencia, riesgos y restricciones, preguntas para validar
// y lo que hay que confirmar con el cliente. Salen de reglas visibles sobre los datos de las otras partes (umbrales
// fijos, abajo), cada una con su fuente y su fecha. Distinguen el dato de la interpretación y ninguna es una
// recomendación: preparan la conversación, no la reemplazan. Sin dependencias de la interfaz.
import type { Concentracion } from './concentracion';
import { NOMBRE_PERFIL, type PerfilNormalizado } from './referencia-invested';
import { familias, monedaExtranjera, type Reparto } from './reparto';

export type TipoClave =
  'hallazgo' | 'diferencia' | 'riesgo' | 'pregunta' | 'confirmar' | 'alternativa';

export interface Clave {
  id: string;
  tipo: TipoClave;
  texto: string;
  fuente: string;
  fecha: string | null;
  naturaleza: 'dato' | 'interpretacion';
}

/** Umbrales de las reglas, a la vista del asesor (en %) */
export const UMBRALES_CLAVES = {
  portafolioMayor: 50,
  tresMayores: 80,
  emisor: 20,
  monedaExtranjera: 30,
  exterior: 30,
  sinDato: 10,
  diferenciaReferencia: 10,
  rentaVariableConservador: 30,
  rentaVariableAgresivo: 20,
} as const;

/** Lo que se confirma con el cliente (parte Cliente) */
export const CONFIRMACIONES = [
  { id: 'perfil', label: 'Su perfil de riesgo sigue vigente' },
  { id: 'horizonte', label: 'Su horizonte de inversión' },
  { id: 'liquidez', label: 'Si necesitará parte de estos recursos pronto' },
  { id: 'objetivos', label: 'Sus objetivos con esta inversión' },
] as const;
export type ConfirmacionId = (typeof CONFIRMACIONES)[number]['id'];

export const FUENTES = {
  saldos: 'Contigo: saldos por portafolio',
  fichas: 'Fichas técnicas e informes mensuales guardados',
  perfil: 'Contigo: perfil registrado de cada contrato',
  mezcla: 'Monitor: pesos de la mezcla al último rebalanceo',
  journey: 'Lo marcado en este journey',
} as const;

export interface EntradaClaves {
  /** Fecha de los saldos (yyyy-mm-dd) */
  fechaSaldos: string | null;
  concentracion: Concentracion | null;
  clase: Reparto | null;
  zona: Reparto | null;
  moneda: Reparto | null;
  /** Cortes de las fichas usadas */
  cortes: { desde: string; hasta: string } | null;
  perfiles: PerfilNormalizado[];
  horizonte: string | null;
  /** Las mezclas de referencia con su composición por clase */
  referencia: { nombre: string; clase: Reparto; fecha: string }[];
  /** Las alternativas que el asesor marcó para evaluar */
  evaluadas: string[];
  confirmados: readonly string[];
}

const p0 = (v: number) => `${Math.round(v)} %`;

export function clavesDe(e: EntradaClaves): Clave[] {
  const c: Clave[] = [];
  const fechaFichas = e.cortes
    ? e.cortes.desde === e.cortes.hasta
      ? e.cortes.hasta
      : `${e.cortes.desde} a ${e.cortes.hasta}`
    : null;
  const agregar = (k: Omit<Clave, 'fecha'> & { fecha?: string | null }) =>
    c.push({ ...k, fecha: k.fecha ?? null });

  // ---- Hallazgos
  const con = e.concentracion;
  if (con?.mayor && con.portafolios > 1 && con.mayor.pct * 100 >= UMBRALES_CLAVES.portafolioMayor) {
    agregar({
      id: 'concentracion-portafolio',
      tipo: 'hallazgo',
      texto: `El ${p0(con.mayor.pct * 100)} del saldo está en un solo portafolio: ${con.mayor.nombre}.`,
      fuente: FUENTES.saldos,
      fecha: e.fechaSaldos,
      naturaleza: 'dato',
    });
  } else if (con?.tresMayores != null && con.tresMayores * 100 >= UMBRALES_CLAVES.tresMayores) {
    agregar({
      id: 'concentracion-tres',
      tipo: 'hallazgo',
      texto: `El ${p0(con.tresMayores * 100)} del saldo está en sus tres portafolios más grandes.`,
      fuente: FUENTES.saldos,
      fecha: e.fechaSaldos,
      naturaleza: 'dato',
    });
  }
  if (con?.emisor && con.emisor.pct * 100 >= UMBRALES_CLAVES.emisor) {
    agregar({
      id: 'concentracion-emisor',
      tipo: 'hallazgo',
      texto: `Al menos el ${p0(con.emisor.pct * 100)} está en un mismo emisor (${con.emisor.emisor}), sumando las principales inversiones de las fichas.`,
      fuente: FUENTES.fichas,
      fecha: fechaFichas,
      naturaleza: 'dato',
    });
  }
  const extranjera = e.moneda ? monedaExtranjera(e.moneda) : null;
  if (extranjera !== null && extranjera >= UMBRALES_CLAVES.monedaExtranjera) {
    agregar({
      id: 'moneda-extranjera',
      tipo: 'hallazgo',
      texto: `El ${p0(extranjera)} está en monedas distintas al peso, sin contar la cobertura cambiaria${(e.moneda?.sinDato ?? 0) >= 1 ? ` (la moneda solo la traen los informes mensuales: falta en el ${p0(e.moneda!.sinDato)} del saldo)` : ''}.`,
      fuente: FUENTES.fichas,
      fecha: fechaFichas,
      naturaleza: 'dato',
    });
  }
  const exterior = e.zona?.partes['internacional'] ?? 0;
  if (exterior >= UMBRALES_CLAVES.exterior) {
    agregar({
      id: 'exterior',
      tipo: 'hallazgo',
      texto: `El ${p0(exterior)} está en emisores, fondos o clases de activo del exterior.`,
      fuente: FUENTES.fichas,
      fecha: fechaFichas,
      naturaleza: 'dato',
    });
  }
  const f = e.clase ? familias(e.clase) : null;
  if (f && e.perfiles.length === 1) {
    const perfil = e.perfiles[0]!;
    const rv = f.rentaVariable;
    const fuera =
      (perfil === 'conservador' && rv >= UMBRALES_CLAVES.rentaVariableConservador) ||
      (perfil === 'agresivo' && rv < UMBRALES_CLAVES.rentaVariableAgresivo);
    if (fuera)
      agregar({
        id: 'perfil-composicion',
        tipo: 'hallazgo',
        texto: `Su perfil registrado es ${NOMBRE_PERFIL[perfil].toLowerCase()} y el ${p0(rv)} está en renta variable: vale la pena validar con el cliente si su perfil y su portafolio siguen alineados.`,
        fuente: `${FUENTES.perfil}; ${FUENTES.fichas}`,
        fecha: fechaFichas,
        naturaleza: 'interpretacion',
      });
  }

  // ---- Diferencias con la referencia
  if (f)
    for (const r of e.referencia) {
      const fr = familias(r.clase);
      const d = fr.rentaVariable - f.rentaVariable;
      if (Math.abs(d) >= UMBRALES_CLAVES.diferenciaReferencia)
        agregar({
          id: `diferencia-${r.nombre}`,
          tipo: 'diferencia',
          texto: `Frente a ${r.nombre} (Estrategia Invested de Skandia): ${p0(Math.abs(d))} ${d > 0 ? 'más' : 'menos'} en renta variable que hoy (${p0(fr.rentaVariable)} contra ${p0(f.rentaVariable)}).`,
          fuente: `${FUENTES.mezcla}; ${FUENTES.fichas}`,
          fecha: r.fecha,
          naturaleza: 'dato',
        });
    }

  // ---- Riesgos y restricciones
  // Sin saldo en lo marcado no hay composición que analizar: el «sin el dato» no aplica
  const conSaldo = !e.concentracion || e.concentracion.total > 0;
  const sinDato = e.clase?.sinDato ?? 100;
  if (conSaldo && sinDato >= UMBRALES_CLAVES.sinDato)
    agregar({
      id: 'sin-dato',
      tipo: 'riesgo',
      texto: `El ${p0(sinDato)} del saldo no tiene ficha guardada o su ficha no trae la composición: el análisis no lo incluye.`,
      fuente: FUENTES.fichas,
      fecha: fechaFichas,
      naturaleza: 'dato',
    });
  agregar({
    id: 'desempeno-pasado',
    tipo: 'riesgo',
    texto:
      'La rentabilidad pasada no garantiza rentabilidades futuras: compara alternativas por su composición, su horizonte y sus condiciones, no solo por cuánto rindieron.',
    fuente: FUENTES.journey,
    naturaleza: 'interpretacion',
  });

  // ---- Lo que hay que confirmar
  const pendientes = (id: string) => !e.confirmados.includes(id);
  if (pendientes('perfil'))
    agregar({
      id: 'confirmar-perfil',
      tipo: 'confirmar',
      texto: e.perfiles.length
        ? `Que su perfil (${e.perfiles.map((p) => NOMBRE_PERFIL[p].toLowerCase()).join(', ')}) sigue vigente: Contigo no informa la fecha del perfilamiento.`
        : 'Su perfil de riesgo: Contigo no trae uno registrado en sus contratos.',
      fuente: FUENTES.perfil,
      naturaleza: 'dato',
    });
  if (pendientes('horizonte'))
    agregar({
      id: 'confirmar-horizonte',
      tipo: 'confirmar',
      texto: e.horizonte
        ? `Que su horizonte sigue siendo ${e.horizonte.toLowerCase()}.`
        : 'Su horizonte de inversión: no está registrado.',
      fuente: FUENTES.perfil,
      naturaleza: 'dato',
    });
  if (pendientes('liquidez'))
    agregar({
      id: 'confirmar-liquidez',
      tipo: 'confirmar',
      texto: 'Si necesitará parte de estos recursos en los próximos 12 meses.',
      fuente: FUENTES.journey,
      naturaleza: 'dato',
    });

  // ---- Preguntas para validar
  agregar({
    id: 'pregunta-objetivo',
    tipo: 'pregunta',
    texto: '¿Qué espera lograr con esta inversión y para cuándo?',
    fuente: FUENTES.journey,
    naturaleza: 'dato',
  });
  if (c.some((k) => k.id.startsWith('concentracion')))
    agregar({
      id: 'pregunta-concentracion',
      tipo: 'pregunta',
      texto: '¿Sabía que buena parte de su saldo está concentrada? ¿Es algo que quiere mantener?',
      fuente: FUENTES.journey,
      naturaleza: 'dato',
    });
  if (c.some((k) => k.id === 'moneda-extranjera' || k.id === 'exterior'))
    agregar({
      id: 'pregunta-moneda',
      tipo: 'pregunta',
      texto:
        '¿Cómo se siente con que una parte de su inversión dependa del dólar y de los mercados internacionales?',
      fuente: FUENTES.journey,
      naturaleza: 'dato',
    });

  // ---- Alternativas marcadas para evaluar
  for (const nombre of e.evaluadas)
    agregar({
      id: `alternativa-${nombre}`,
      tipo: 'alternativa',
      texto: `Evaluar con el cliente: ${nombre}.`,
      fuente: FUENTES.journey,
      naturaleza: 'dato',
    });
  return c;
}

export const TITULO_TIPO: Record<TipoClave, string> = {
  hallazgo: 'Hallazgos',
  diferencia: 'Diferencias con la referencia',
  riesgo: 'Riesgos y restricciones',
  confirmar: 'Por confirmar con el cliente',
  pregunta: 'Preguntas para validar',
  alternativa: 'Alternativas para evaluar',
};
