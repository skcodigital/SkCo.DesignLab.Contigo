// Lógica de la parte «Decisión» del journey de estrategia (ParteDecision de Wealth Navigator): lo que decidió el cliente
// (también mantener su estrategia o no hacer cambios), la Recomendación Profesional cuando la decisión cambia la
// asignación y el seguimiento. El journey no crea ni llena una Recomendación Profesional: lleva al proceso oficial de
// Contigo y vincula la que el asesor ya finalizó. Si no hay una vinculada, la gestión queda «pendiente de Recomendación
// Profesional». Ninguna decisión ejecuta movimientos. Sin la plantilla.
import type { OpcionDecision } from '../../constants/textos';
import type { RecomendacionResumen } from '../../interfaces/estrategia';
import type { RpVinculada, ValorDecision } from '../../interfaces/valores';
import type { Seccion } from '../../interfaces/seccion';
import { fmtFecha } from '../portafolios/formato';

export type { RpVinculada, ValorDecision };

/** La línea de las fuentes del resumen de cierre */
export function lineaFuentes(f: ValorDecision['fuentes']): string | null {
  if (!f) return null;
  const partes = [
    f.saldosAl ? `saldos de Contigo al ${f.saldosAl} (últimos 12 meses)` : null,
    f.cortes
      ? `fichas técnicas e informes con corte ${f.cortes.desde === f.cortes.hasta ? f.cortes.hasta : `${f.cortes.desde} a ${f.cortes.hasta}`}`
      : null,
    'métricas y mezclas Invested de Monitor',
  ].filter(Boolean);
  return partes.join('; ').replace(/\d{4}-\d{2}-\d{2}/g, (f) => fmtFecha(f));
}

/** La decisión pasa por el proceso de Recomendación Profesional de Contigo */
export const requiereRecomendacion = (d: OpcionDecision | undefined) =>
  d?.action?.actionType === 'recomendacion-profesional';

/**
 * Aprobada por el asesor certificado: finalizada o radicada (la versión firme). En borrador o pendiente de aprobación
 * el cliente aún no ha decidido sobre ella
 */
export const rpAprobada = (estado: string | null | undefined) =>
  /^(finalizada|radicada)$/i.test((estado ?? '').trim());

/** La decisión del cliente frente a la Recomendación Profesional, con los textos de Legal (16 de diciembre de 2026) */
export const TEXTOS_DECISION_CLIENTE = {
  acepta: 'Cliente acepta la recomendación de Skandia',
  seAparta: 'Cliente se aparta de la recomendación de Skandia',
} as const;

/**
 * Lo que se muestra de la decisión del cliente: solo con la recomendación aprobada (nunca sobre un borrador ni mientras
 * espera la aprobación), «acepta» o «se aparta»; un valor que no se reconoce se muestra tal cual. null si no va
 */
export function textoDecisionCliente(
  estado: string | null | undefined,
  decision: string | null | undefined,
): string | null {
  const d = (decision ?? '').trim();
  if (!d || !rpAprobada(estado)) return null;
  if (/^(no[\s_-]*acept|not[\s_-]*accept|rechaz|reject|se aparta|aparta)/i.test(d))
    return TEXTOS_DECISION_CLIENTE.seAparta;
  if (/^(acept|accept)/i.test(d)) return TEXTOS_DECISION_CLIENTE.acepta;
  return d.toLowerCase();
}

/**
 * Las que se pueden vincular: finalizadas o radicadas y hechas desde que empezó esta conversación (una anterior no
 * respalda la decisión de hoy)
 */
export const rpVinculable = (r: { estado: string | null; fecha: string | null }, desde: string) =>
  rpAprobada(r.estado) && !!r.fecha && r.fecha.slice(0, 10) >= desde.slice(0, 10);

export const TEXTO_PENDIENTE_RP =
  'Queda pendiente de Recomendación Profesional: haz la recomendación en Contigo y vincúlala aquí antes de cualquier cambio de asignación.';

/**
 * La nota del Cierre cuando la estrategia elegida está por fuera del perfil (decisión de producto del 16 de diciembre
 * de 2026: avisa, nunca bloquea). Va junto a «Registrar la decisión», que sigue habilitado
 */
export const TEXTO_FUERA_DE_PERFIL =
  'La estrategia elegida está por fuera de su perfil de riesgo. Para registrarla, haz en Contigo la Recomendación Profesional en la que el cliente deja constancia de que se aparta de la recomendación de Skandia para su perfil y asume ese riesgo.';

/**
 * Fuera de su perfil en el Cierre: lo mismo que dice la alerta de «Armar la estrategia», solo en Autogestión (en las
 * mezclas Invested no se alerta) y con la lectura de la distribución que se armó
 */
export const fueraDePerfil = (
  camino: string | null | undefined,
  estado: string | null | undefined,
) => camino === 'autogestion' && estado === 'no-coincide';

/**
 * Las fuentes del análisis quedan en la decisión para el resumen de cierre: las nuevas, o null si no hay que cambiar
 * nada (solo lectura, decisión ya registrada, saldos aún consultándose o las mismas de antes)
 */
export function fuentesPorPoner(
  e: { readOnly: boolean; registrada: boolean; cargando: boolean },
  actual: ValorDecision['fuentes'],
  saldosAl: string | null,
  cortes: { desde: string; hasta: string } | null,
): NonNullable<ValorDecision['fuentes']> | null {
  if (e.readOnly || e.registrada || e.cargando) return null;
  if (
    actual &&
    actual.saldosAl === saldosAl &&
    JSON.stringify(actual.cortes) === JSON.stringify(cortes)
  )
    return null;
  return { saldosAl, cortes };
}

/** Lo que se envía al cerrar (y al armar el resumen) */
export const entradaCierre = (value: Partial<ValorDecision>) => ({
  codigoDecision: value.decision ?? '',
  codigosPasos: value.pasos ?? [],
  fechaSeguimiento: value.fechaSeguimiento || null,
  notas: value.notas || null,
});

/** La fecha de seguimiento es obligatoria al programar un seguimiento o al posponer */
export const pideFecha = (value: Partial<ValorDecision>) =>
  (value.pasos ?? []).includes('programar-seguimiento') || value.decision === 'posponer';

/** Se puede registrar: hay decisión y, si se pide, fecha de seguimiento */
export const listoParaRegistrar = (value: Partial<ValorDecision>) =>
  !!value.decision && (!pideFecha(value) || !!value.fechaSeguimiento);

/** Marca o desmarca un próximo paso */
export const alternarPaso = (pasos: readonly string[] | undefined, code: string): string[] =>
  (pasos ?? []).includes(code) ? (pasos ?? []).filter((x) => x !== code) : [...(pasos ?? []), code];

/** Vincula una Recomendación Profesional o, si ya estaba vinculada, la desvincula */
export const alternarRp = (
  actual: RpVinculada | null | undefined,
  r: RecomendacionResumen,
): RpVinculada | null =>
  actual?.id === r.id ? null : { id: r.id, folio: r.folio, fecha: r.fecha, estado: r.estado };

export const MAX_NOTAS_DECISION = 500;

// --- Decisión registrada ---

export const TITULO_DECISION_REGISTRADA = 'Decisión registrada';
export const AYUDA_DECISION_REGISTRADA =
  'La gestión queda con su seguimiento. Completar el journey no significa que hubo un movimiento: eso se verifica después en Contigo.';

/** El nombre de la decisión registrada; su código si no está en las opciones */
export const etiquetaDecision = (decisiones: readonly OpcionDecision[], code: string) =>
  decisiones.find((d) => d.code === code)?.label ?? code;

/** Lo de la Recomendación Profesional en la decisión registrada */
export const textoRpRegistrada = (rp: RpVinculada | null | undefined) =>
  rp ? `Recomendación Profesional ${rp.folio ?? ''} vinculada.` : TEXTO_PENDIENTE_RP;

/** «Seguimiento el 12 dic 2026.» */
export const textoSeguimiento = (fecha: string) =>
  `Seguimiento el ${fmtFecha(fecha.slice(0, 10))}.`;

export const ENVIAR_RESUMEN = 'Enviar el resumen al cliente';

// --- La decisión ---

export const TITULO_QUE_DECIDIO = '¿Qué decidió el cliente?';
export const AYUDA_QUE_DECIDIO =
  'Mantener su estrategia o no hacer cambios también es una decisión válida y se registra igual.';
export const CON_RECOMENDACION = 'Con Recomendación Profesional';

export const TITULO_RECOMENDACION = 'Recomendación Profesional';
export const AYUDA_RECOMENDACION =
  'Si la decisión cambia la asignación del cliente, elige por dónde se hará el proceso de Recomendación Profesional. Mostrar o comparar alternativas no es, por sí solo, una recomendación.';
export const ABRE_RECOMENDACION =
  'Abre «Recomendación Profesional» en la ficha del cliente en Contigo; cuando la finalices, aparece aquí para vincularla.';
export const CONSULTANDO_RECOMENDACIONES_DECISION =
  'Consultando sus Recomendaciones Profesionales…';
export const SIN_RECOMENDACIONES = 'No tienes Recomendaciones Profesionales con este cliente.';
export const FUENTE_RECOMENDACIONES =
  'Contigo: Recomendaciones Profesionales del asesor con el cliente';
/** Cuántas Recomendaciones Profesionales se listan */
export const MAX_RECOMENDACIONES = 6;

/** Una Recomendación Profesional de la lista, lista para pintar */
export interface FilaRecomendacion {
  r: RecomendacionResumen;
  /** «R-1234 · 12 nov 2026 · Finalizada · aceptada» */
  texto: string;
  vinculable: boolean;
  /** Por qué no se puede vincular; null si se puede */
  motivo: string | null;
  vinculada: boolean;
}

/** Las Recomendaciones Profesionales para vincular; `desde`: cuándo empezó la conversación */
export const filasRecomendaciones = (
  recomendaciones: readonly RecomendacionResumen[],
  desde: string,
  rp: RpVinculada | null | undefined,
): FilaRecomendacion[] =>
  recomendaciones.slice(0, MAX_RECOMENDACIONES).map((r) => {
    const vinculable = rpVinculable(r, desde);
    return {
      r,
      texto: [
        r.folio ?? 'Sin folio',
        r.fecha ? fmtFecha(r.fecha.slice(0, 10)) : '—',
        r.estado ?? '—',
        textoDecisionCliente(r.estado, r.decisionCliente),
      ]
        .filter(Boolean)
        .join(' · '),
      vinculable,
      motivo: vinculable
        ? null
        : rpAprobada(r.estado)
          ? 'Anterior a esta conversación: no se vincula'
          : 'Sin finalizar',
      vinculada: rp?.id === r.id,
    };
  });

export const textoBotonRp = (vinculada: boolean) => (vinculada ? 'Vinculada' : 'Vincular');

/** Por qué no se ven las Recomendaciones Profesionales */
export const textoErrorRecomendaciones = (s: Extract<Seccion<unknown>, { estado: 'error' }>) =>
  `${s.mensaje} (${s.servicio ?? 'Contigo'}).`;

export const TITULO_PROXIMOS_PASOS = 'Próximos pasos y seguimiento';
export const etiquetaFechaSeguimiento = (obligatoria: boolean) =>
  `Fecha de seguimiento${obligatoria ? ' (obligatoria)' : ''}`;
export const ETIQUETA_NOTAS_DECISION = 'Notas';

export const textoVerResumen = (visible: boolean) =>
  visible ? 'Ocultar el resumen' : 'Ver el resumen que queda registrado';

export const FALTA_FECHA = {
  titulo: 'Falta la fecha de seguimiento',
  texto: 'Elige cuándo vas a hacer el seguimiento.',
} as const;
export const REGISTRAR_DECISION = 'Registrar la decisión';
