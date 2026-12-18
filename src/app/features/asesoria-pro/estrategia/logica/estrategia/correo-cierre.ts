// El correo al cliente del Cierre de «Revisión de estrategia de inversión» (como en el laboratorio de Lovable): lo que
// decidieron, la estrategia que queda, la Recomendación Profesional (su última, la de la decisión si la pide y la
// constancia si la estrategia está por fuera de su perfil), los próximos pasos con la reunión y los avisos ya validados
// del journey. De usted o de tú, como lo elija el asesor. Lógica pura, sin I/O.
import { DECISIONES, PROXIMOS_PASOS } from '../../constants/textos';
import type { RpVinculada, ValorAlternativas } from '../../interfaces/valores';
import { textosCorreo, type BloqueCorreo, type Tratamiento } from '../../../utils/correo-cliente';
import { fmtFecha } from '../portafolios/formato';
import { AVISO_SIMULACION } from './comparacion';
import { CAMINOS } from './parte-alternativas';
import { requiereRecomendacion } from './parte-decision';

/** La decisión que corresponde a lo que se armó en «Armar la estrategia» */
export function decisionDelPaso(a: ValorAlternativas): string | null {
  if (a.camino === 'invested') return 'invested';
  if (a.camino === 'autogestion' && a.gestion) return 'autogestion-' + a.gestion;
  return null;
}

/** Las palabras de la línea de detalle que se dirigen al cliente, de usted o de tú */
export const PALABRAS_TRATO = {
  usted: { cambia: 'Cambia', rebalancea: 'Rebalancea', sus: 'Sus', sigue: 'Sigue con su' },
  tu: { cambia: 'Cambias', rebalancea: 'Rebalanceas', sus: 'Tus', sigue: 'Sigues con tu' },
} as const satisfies Record<Tratamiento, Record<string, string>>;

/** La línea de detalle de cada opción; con lo armado en el paso anterior cuando aplica. De usted por defecto */
export function detalleOpcion(
  code: string,
  a: ValorAlternativas,
  trato: Tratamiento = 'usted',
): string {
  const w = PALABRAS_TRATO[trato];
  const n = Object.values(a.propuesta ?? {}).filter((p) => p > 0).length;
  const armada = code === decisionDelPaso(a);
  switch (code) {
    case 'invested':
      return armada && a.mezcla
        ? 'Mezcla ' + (a.nombres?.[a.mezcla] ?? a.mezcla)
        : 'Skandia gestiona la estrategia';
    case 'autogestion-total':
      return armada && n
        ? w.cambia + ' toda la estrategia a ' + n + (n === 1 ? ' portafolio' : ' portafolios')
        : w.cambia + ' toda la estrategia';
    case 'autogestion-parcial':
      return armada && a.parcial
        ? w.rebalancea + ' ' + (a.nombres?.[a.parcial] ?? a.parcial)
        : w.rebalancea + ' un portafolio';
    case 'autogestion-aportes':
      return armada && n
        ? w.sus + ' próximos aportes van a ' + n + (n === 1 ? ' portafolio' : ' portafolios')
        : 'Solo cambian los aportes futuros';
    case 'mantener-estrategia':
      return w.sigue + ' estrategia de hoy';
    default:
      return '';
  }
}

/** El nombre de la decisión para el cliente: de tú, «su»/«sus» pasan a «tu»/«tus» («Mantener tu estrategia actual») */
export function etiquetaParaCliente(label: string, trato: Tratamiento = 'usted'): string {
  if (trato !== 'tu') return label;
  return label.replace(
    /(^|[^\p{L}])([Ss])u(s?)(?![\p{L}])/gu,
    (_, antes: string, s: string, plural: string) => `${antes}${s === 'S' ? 'T' : 't'}u${plural}`,
  );
}

/** La estrategia que queda (la mezcla, o los portafolios con su peso), solo si la decisión es la que se armó */
export interface EstrategiaDestacada {
  titulo: string;
  valor: string;
  filas: { n: string; p: number }[];
}

export function estrategiaDestacada(
  decision: string | null | undefined,
  a: ValorAlternativas,
): EstrategiaDestacada | null {
  if (!decision || decision !== decisionDelPaso(a)) return null;
  const nom = (id: string) => a.nombres?.[id] ?? id;
  if (a.camino === 'invested' && a.mezcla)
    return { titulo: 'Mezcla elegida', valor: nom(a.mezcla), filas: [] };
  if (a.camino === 'autogestion') {
    const filas = Object.entries(a.propuesta)
      .filter(([, p]) => p > 0)
      .sort((x, y) => y[1] - x[1])
      .map(([id, p]) => ({ n: nom(id), p: Math.round(p) }));
    if (!filas.length) return null;
    return {
      titulo: 'Nueva estrategia',
      valor: filas.length === 1 ? '1 portafolio' : filas.length + ' portafolios',
      filas,
    };
  }
  return null;
}

/** «(hora de Colombia)»: la reunión se agenda en la hora de Bogotá */
export const HORA_DE_COLOMBIA = 'hora de Colombia';

// Los avisos ya validados del journey, con los mismos textos de la pantalla: el de la simulación y el de cada camino
const camino = (id: 'invested' | 'autogestion') => CAMINOS.find((c) => c.id === id);
export const AVISO_SIMULACION_CORREO = `${AVISO_SIMULACION.titulo}. ${AVISO_SIMULACION.texto}`;
export const AVISO_AUTOGESTION = `${camino('autogestion')?.titulo} · ${camino('autogestion')?.texto}`;
export const AVISO_INVESTED = `${camino('invested')?.titulo} · ${camino('invested')?.texto}`;

/** La simulación si se armó una estrategia y el del camino de la decisión; mantener la estrategia no lleva el del camino */
export function avisosDelCorreo(
  decision: string | null | undefined,
  a: ValorAlternativas,
): string[] {
  return [
    ...(a.camino ? [AVISO_SIMULACION_CORREO] : []),
    ...(decision?.startsWith('autogestion-') ? [AVISO_AUTOGESTION] : []),
    ...(decision === 'invested' ? [AVISO_INVESTED] : []),
  ];
}

/** Las decisiones cuya línea de detalle dice algo que la estrategia destacada no dice */
const CON_DETALLE = new Set(['autogestion-parcial', 'autogestion-aportes']);

export interface EntradaCorreoCierre {
  /** El código de la decisión elegida */
  decision: string | null;
  alternativas: ValorAlternativas;
  /** Los próximos pasos marcados (sus códigos) */
  pasos: readonly string[];
  /** La reunión de seguimiento (aaaa-mm-dd y HH:MM); sin fecha no hay reunión */
  seguimiento: { fecha: string; hora: string } | null;
  /** La Recomendación Profesional vinculada a la decisión */
  rp: RpVinculada | null;
  /** La última Recomendación Profesional finalizada del cliente: su fecha, perfil y mezcla (lo que falte no se dice) */
  ultima?: { fecha: string | null; perfil: string | null; mezcla: string | null } | null;
  /** La estrategia elegida está por fuera de su perfil de riesgo (la alerta de «Armar la estrategia») */
  fueraDePerfil?: boolean;
}

/** «Su última Recomendación Profesional es del 12 nov 2026: perfil Moderado, mezcla Paciente.» */
export function lineaUltimaRp(
  u: NonNullable<EntradaCorreoCierre['ultima']>,
  trato: Tratamiento = 'usted',
): string {
  const x = textosCorreo(trato);
  const f = u.fecha ? fmtFecha(u.fecha.slice(0, 10)) : null;
  const detalle = [
    u.perfil ? `perfil ${u.perfil}` : null,
    u.mezcla ? `mezcla ${u.mezcla}` : null,
  ].filter(Boolean);
  return `${x.ultimaRp}${f ? ` es del ${f}` : ''}${detalle.length ? `: ${detalle.join(', ')}` : ''}.`;
}

/** Las secciones del correo del Cierre, en su orden; las vacías no salen */
export function bloquesCorreoCierre(
  e: EntradaCorreoCierre,
  trato: Tratamiento = 'usted',
): BloqueCorreo[] {
  const x = textosCorreo(trato);
  const opcion = DECISIONES.find((d) => d.code === e.decision);
  const destacada = estrategiaDestacada(e.decision, e.alternativas);
  const detalle =
    destacada && e.decision && CON_DETALLE.has(e.decision)
      ? detalleOpcion(e.decision, e.alternativas, trato)
      : '';

  const decidido = [
    ...(opcion ? [etiquetaParaCliente(opcion.label, trato)] : []),
    ...(destacada
      ? [
          {
            texto: `${destacada.titulo}: ${[destacada.valor, ...(detalle ? [detalle] : [])].join(' · ')}`,
            sub: destacada.filas.map((f) => `${f.n}: ${f.p} %`),
          },
        ]
      : []),
  ];

  // La última que tiene, la de la decisión de hoy si la pide (Invested) y, fuera de su perfil, la constancia
  const recomendacion = [
    ...(e.ultima ? [lineaUltimaRp(e.ultima, trato)] : []),
    ...(requiereRecomendacion(opcion)
      ? [
          e.rp
            ? `${x.rpVinculada}${e.rp.fecha ? ` del ${fmtFecha(e.rp.fecha.slice(0, 10))}` : ''}.`
            : x.rpPendiente,
        ]
      : []),
    ...(e.fueraDePerfil ? [x.fueraDePerfil] : []),
  ];

  const fecha = (e.seguimiento?.fecha ?? '').slice(0, 10);
  const hora = (e.seguimiento?.hora ?? '').trim();
  const reunion = fecha
    ? [`${x.reunion}: ${fmtFecha(fecha)}${hora ? `, ${hora} (${HORA_DE_COLOMBIA})` : ''}.`]
    : [];
  // El correo es el envío mismo, y «Programar un seguimiento» ya es la reunión
  const pasos = PROXIMOS_PASOS.filter(
    (p) =>
      e.pasos.includes(p.code) &&
      p.code !== 'enviar-resumen' &&
      !(reunion.length && p.code === 'programar-seguimiento'),
  ).map((p) => p.label);

  return [
    { titulo: x.decidido, puntos: decidido },
    { titulo: x.recomendacion, puntos: recomendacion },
    { titulo: x.proximos, puntos: [...reunion, ...pasos] },
    { titulo: x.avisos, puntos: avisosDelCorreo(e.decision, e.alternativas) },
  ].filter((b) => b.puntos.length > 0);
}
