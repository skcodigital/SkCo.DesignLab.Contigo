// Lógica de la parte «Alternativas» del journey de estrategia (ParteAlternativas de Wealth Navigator, 1 de diciembre de
// 2026), como «Gestión de portafolios» del portal de clientes: dos caminos sobre los contratos marcados en la parte
// Cliente.
// - Estrategia Invested: la mezcla de su última Recomendación Profesional o, sin ella, las mezclas que Monitor asocia al
//   perfil registrado en los contratos marcados (sin preseleccionar). Se asigna con una Recomendación Profesional en
//   Contigo, nunca desde aquí.
// - Autogestión (sólo ejecución): gestión total, parcial o de aportes futuros, con un constructor de portafolios y
//   porcentajes (autogestion.ts).
// Nada aquí es una recomendación ni una orden. Sin la plantilla.
import type { MezclaInvested, PosicionCliente } from '../../interfaces/estrategia';
import type { ObjetivoRevision, ValorAlternativas } from '../../interfaces/valores';
import { fmtP0 } from '../portafolios/analisis-ficha';
import { fmtFecha, fmtPesosCorto } from '../portafolios/formato';
import { ETIQUETA_INVESTED, type DatosAlternativas } from './alternativas';
import { refMezcla, type Alternativa } from './comparador';
import type { VentanaHistorico } from './historico';
import { avanceObjetivo, NOMBRE_HORIZONTE, textoPlazo } from './objetivo';
import { esVoluntario, totalDe } from './posiciones';
import { pesosDeSaldos, TIPOS_GESTION, type Camino, type Pesos } from './propuesta';
import { NOMBRE_PERFIL, type ReferenciaInvested } from './referencia-invested';

export type { ValorAlternativas };

/** Lo que el asesor dejó armado en Alternativas, en una línea corta (resumen del recorrido) */
export function resumenAlternativas(v: Partial<ValorAlternativas>): string | null {
  if (v.camino === 'invested')
    return v.mezcla ? (v.nombres?.[v.mezcla] ?? v.mezcla) : ETIQUETA_INVESTED;
  if (v.camino === 'autogestion') {
    const tipo = TIPOS_GESTION.find((t) => t.id === v.gestion)?.nombre.toLowerCase();
    const n = Object.values(v.propuesta ?? {}).filter((x) => x > 0).length;
    return ['Autogestión', tipo, n ? `${n} ${n === 1 ? 'portafolio' : 'portafolios'}` : null]
      .filter(Boolean)
      .join(' · ');
  }
  return null;
}

/** Lo que el asesor dejó armado en Alternativas, completo (cierre y claves) */
export function lineaAlternativas(v: Partial<ValorAlternativas>): string | null {
  const nombre = (id: string) => v.nombres?.[id] ?? id;
  if (v.camino === 'invested')
    return v.mezcla ? `${ETIQUETA_INVESTED}: ${nombre(v.mezcla)}` : ETIQUETA_INVESTED;
  if (v.camino === 'autogestion') {
    const tipo = TIPOS_GESTION.find((t) => t.id === v.gestion)?.nombre;
    const p = Object.entries(v.propuesta ?? {})
      .filter(([, x]) => x > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([id, x]) => `${nombre(id)} ${fmtP0(x)}`);
    return [`Autogestión${tipo ? ` · ${tipo.toLowerCase()}` : ''}`, p.join(', ')]
      .filter(Boolean)
      .join(': ');
  }
  return null;
}

/** El cambio que se guarda: lo nuevo sobre lo de antes, sumando los nombres */
export const ponerAlternativas = (
  value: Partial<ValorAlternativas>,
  c: Partial<ValorAlternativas>,
): Partial<ValorAlternativas> => ({
  ...value,
  ...c,
  nombres: { ...(value.nombres ?? {}), ...(c.nombres ?? {}) },
});

/** La ventana de la gráfica histórica cuando el asesor no ha elegido otra */
export const VENTANA_POR_DEFECTO: VentanaHistorico = '3a';

/** Lo voluntario de los contratos marcados: las posiciones, los pesos de hoy y el saldo de cada portafolio */
export function voluntarioDe(posiciones: readonly PosicionCliente[]): {
  vol: PosicionCliente[];
  hoy: Pesos;
  saldos: Record<string, number>;
} {
  const vol = posiciones.filter((p) => esVoluntario(p.producto));
  const saldos: Record<string, number> = {};
  for (const p of vol)
    saldos[p.portafolio.toUpperCase()] = (saldos[p.portafolio.toUpperCase()] ?? 0) + p.saldo;
  return { vol, hoy: pesosDeSaldos(vol), saldos };
}

/**
 * El nombre de cada portafolio o mezcla: el del catálogo, el de las mezclas, el del cliente o el guardado en la parte;
 * si no, el id
 */
export function nombresAlternativas(
  d: Pick<DatosAlternativas, 'fondos' | 'mezclas'>,
  vol: readonly PosicionCliente[],
  guardados: Record<string, string> | undefined,
): (id: string) => string {
  const m = new Map<string, string>();
  for (const f of d.fondos) m.set(f.id.toUpperCase(), f.nombre);
  for (const mz of d.mezclas)
    if (mz.pesos.estado === 'ok')
      for (const p of mz.pesos.datos) if (p.id) m.set(p.id.toUpperCase(), p.nombre);
  for (const p of vol) m.set(p.portafolio.toUpperCase(), p.nombre);
  for (const mz of d.mezclas) m.set(mz.id, mz.nombre);
  return (id: string) => m.get(id.toUpperCase()) ?? m.get(id) ?? guardados?.[id] ?? id;
}

export const CONSULTANDO_ALTERNATIVAS = 'Consultando las alternativas en Monitor…';

/** Por qué no se pueden explorar alternativas todavía; null si sí */
export function avisoAlternativas(
  contratos: readonly string[],
  d: Pick<DatosAlternativas, 'datos'>,
  vol: readonly PosicionCliente[],
): { titulo: string; texto: string } | null {
  if (!contratos.length)
    return {
      titulo: 'No hay contratos marcados',
      texto: 'Marca en la parte Cliente los contratos sobre los que va la conversación.',
    };
  if (!d.datos)
    return { titulo: 'No se pudieron consultar las alternativas', texto: 'Contigo no respondió.' };
  if (!vol.length)
    return {
      titulo: 'Sin saldo voluntario en los contratos marcados',
      texto: 'Las alternativas se exploran en pensión voluntaria y FIC.',
    };
  return null;
}

/** «Sobre $223,1 M voluntarios en 2 contratos marcados» */
export const textoContexto = (saldo: number, contratos: number) =>
  `Sobre ${fmtPesosCorto(saldo)} voluntarios en ${contratos} ${contratos === 1 ? 'contrato marcado' : 'contratos marcados'}`;

/** «Objetivo: Casa · en 3 años (mediano plazo)»; null sin objetivo. `hoy`: yyyy-mm-dd */
export function textoObjetivoContexto(
  objetivo: ObjetivoRevision | null | undefined,
  saldo: number,
  hoy: string,
): { nombre: string; plazo: string } | null {
  if (!objetivo) return null;
  const a = avanceObjetivo(objetivo, saldo, hoy);
  return {
    nombre: objetivo.nombre,
    plazo:
      a?.meses != null && a.meses >= 0 && a.horizonte
        ? ` · en ${textoPlazo(a.meses)} (${NOMBRE_HORIZONTE[a.horizonte]})`
        : '',
  };
}

export const TITULO_CAMINO = '¿Cómo quiere gestionar su inversión?';
export const AYUDA_CAMINO =
  'Los dos caminos que el cliente ve en «Gestión de portafolios» del portal de clientes. Elígelo con él: lo que sigue depende del camino.';

/** Los dos caminos, como tarjetas */
export const CAMINOS: readonly { id: Camino; titulo: string; texto: string }[] = [
  {
    id: 'invested',
    titulo: ETIQUETA_INVESTED,
    texto:
      'Skandia selecciona sus inversiones con la Recomendación Profesional de Invest-Ed, según su perfil y sus objetivos. Se asigna con una Recomendación Profesional en Contigo.',
  },
  {
    id: 'autogestion',
    titulo: 'Autogestión',
    texto:
      'El cliente elige sus portafolios y sus porcentajes. Es un servicio de sólo ejecución: no recibe un análisis de conveniencia ni una Recomendación Profesional de Skandia.',
  },
];

export const textoBotonCamino = (activo: boolean) => (activo ? 'Elegido' : 'Elegir');

// --- Camino Invested ---

/** Los pesos de una mezcla por portafolio (id en mayúsculas) y los que Monitor no identifica */
export function pesosDeMezcla(m: MezclaInvested | undefined): { pesos: Pesos; sinId: string[] } {
  if (!m || m.pesos.estado !== 'ok') return { pesos: {}, sinId: [] };
  const pesos: Pesos = {};
  const sinId: string[] = [];
  for (const p of m.pesos.datos) {
    if (p.id) pesos[p.id.toUpperCase()] = (pesos[p.id.toUpperCase()] ?? 0) + p.pct;
    else sinId.push(p.nombre);
  }
  return { pesos, sinId };
}

export const TITULO_INVESTED = `${ETIQUETA_INVESTED} según su perfil`;
export const AYUDA_INVESTED =
  'La mezcla de su última Recomendación Profesional; sin ella, las que Monitor asocia al perfil registrado en los contratos marcados (correspondencia pendiente de validar con Inversiones). Se asigna con una Recomendación Profesional en Contigo: ve a la parte Decisión.';
export const ETIQUETA_INVEST_ED = 'Invest-Ed';
export const SU_ULTIMA_RP = 'Su última RP';
export const SIN_PESOS_MEZCLA = 'Monitor no entregó los pesos de esta mezcla.';

/** Sin perfil en los contratos marcados, el asesor elige entre todas las mezclas */
export const opcionesMezcla = (d: Pick<DatosAlternativas, 'referencia' | 'mezclas'>) => {
  const r = d.referencia;
  return r && r.mezclas.length ? d.mezclas.filter((m) => r.mezclas.includes(m.id)) : d.mezclas;
};

/**
 * La mezcla de la Recomendación Profesional queda elegida (el asesor la puede cambiar): el cambio que hay que guardar,
 * o null si no hay nada que poner
 */
export function preseleccionPorPoner(
  readOnly: boolean,
  mezcla: string | null,
  d: Pick<DatosAlternativas, 'referencia' | 'mezclas'>,
): Partial<ValorAlternativas> | null {
  const r = d.referencia;
  if (readOnly || mezcla || !r?.preseleccionada) return null;
  const m = d.mezclas.find((x) => x.id === r.preseleccionada);
  return { mezcla: r.preseleccionada, nombres: m ? { [m.id]: m.nombre } : {} };
}

/** La mezcla elegida: la del asesor o la de la Recomendación Profesional */
export const mezclaElegida = (mezcla: string | null, r: ReferenciaInvested | null) =>
  mezcla ?? r?.preseleccionada ?? null;

/** Por qué son estas mezclas, según el modo de la referencia */
export function textoReferencia(r: ReferenciaInvested | null): string {
  const perfiles = (r?.perfiles ?? []).map((p) => NOMBRE_PERFIL[p].toLowerCase());
  return r?.modo === 'recomendacion'
    ? `La mezcla de su última Recomendación Profesional${r.fecha ? `, del ${fmtFecha(r.fecha.slice(0, 10))}` : ''}${perfiles.length ? ` (perfil ${perfiles[0]})` : ''}.`
    : r?.modo === 'perfil'
      ? `No tiene una Recomendación Profesional finalizada: estas son las mezclas del perfil ${perfiles[0]} registrado en los contratos marcados. Elige con el cliente cuál evaluar.`
      : r?.modo === 'varios-perfiles'
        ? `Los contratos marcados tienen perfiles distintos (${perfiles.join(' y ')}): estas son las mezclas de cada uno.`
        : 'Los contratos marcados no traen un perfil registrado: elige con el cliente la mezcla que van a evaluar, o actualicen su perfil.';
}

/** La composición por clase de una mezcla, para su barra; null si Monitor no entregó sus pesos */
export function composicionMezcla(
  d: Pick<DatosAlternativas, 'alternativa'>,
  id: string,
): Alternativa | null {
  const a = d.alternativa(refMezcla(id));
  return a && a.clase.sinDato < 99.99 ? a : null;
}

export const etiquetaBarraMezcla = (a: Alternativa) => `Composición de ${a.nombre}`;

/** «Ver los portafolios de Invested Paciente (5)» */
export const verPortafoliosMezcla = (m: MezclaInvested, n: number) =>
  `Ver los portafolios de ${m.nombre} (${n})`;

/** Los portafolios de una mezcla, del más grande al más pequeño */
export const portafoliosDeMezcla = (m: MezclaInvested) =>
  m.pesos.estado === 'ok' ? [...m.pesos.datos].sort((a, b) => b.pct - a.pct) : [];

/** Por qué no se ven los pesos de la mezcla */
export const textoSinPesos = (m: MezclaInvested) =>
  m.pesos.estado === 'error' ? `${m.pesos.mensaje} (Monitor).` : SIN_PESOS_MEZCLA;

/** Los portafolios de la mezcla que Monitor no identifica */
export const textoSinId = (sinId: readonly string[]) =>
  `Sin identificar en Monitor: ${sinId.join(', ')}. Su peso queda fuera de la composición y de la gráfica.`;

export const FUENTE_MEZCLAS =
  'Monitor: pesos de cada mezcla al último rebalanceo, por la ficha de cada portafolio';
export const PREFIJO_FUENTE_MEZCLAS = 'consultado el';

/** El saldo voluntario de los contratos marcados */
export const saldoVoluntario = (vol: readonly PosicionCliente[]) => totalDe(vol);
