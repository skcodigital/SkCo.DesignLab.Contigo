// Lógica de la parte «Cliente» del journey de estrategia (ParteCliente de Wealth Navigator, 1 de diciembre de 2026):
// los contratos que tiene en Skandia con un check para llevar a la conversación (la lista estándar de contratos;
// obligatorias y cesantías se ven pero no se marcan), su última Recomendación Profesional en una línea con las
// anteriores a un clic, el objetivo al que se asocia la revisión (opcional) y lo que el asesor confirma con el cliente.
// Sin la plantilla.
import type { ContratoContigo } from '../../interfaces/contigo';
import type {
  PerfilContrato,
  PerfilEstrategia,
  RecomendacionResumen,
} from '../../interfaces/estrategia';
import type { ValorCliente } from '../../interfaces/valores';
import { fmtFecha } from '../portafolios/formato';
import { deLosContratos, seleccionable } from './contratos';
import type { PosicionesCliente } from './datos';
import { textoDecisionCliente } from './parte-decision';
import { totalDe } from './posiciones';

export type { ValorCliente };

/** Una fecha ISO de Contigo para leer: «12 nov 2026»; «—» sin fecha */
export const fechaRecomendacion = (iso: string | null) => (iso ? fmtFecha(iso.slice(0, 10)) : '—');

/** «perfil moderado · horizonte largo · mezcla Invested Paciente»; null sin nada */
export const detallePerfil = (c: PerfilContrato | undefined) =>
  c
    ? [
        c.perfil ? `perfil ${c.perfil.toLowerCase()}` : null,
        c.horizonte ? `horizonte ${c.horizonte.toLowerCase()}` : null,
        c.mezcla ? `mezcla ${c.mezcla}` : null,
      ]
        .filter(Boolean)
        .join(' · ') || null
    : null;

/** Una fila de la lista estándar de contratos (FilaContrato de SelectorContratos en Wealth Navigator) */
export interface FilaContrato {
  numero: string;
  producto: string;
  /** El nombre que le puso el cliente */
  nombre: string | null;
  saldo: number | null;
  /** Perfil, horizonte… en una línea (opcional) */
  detalle?: string | null | undefined;
  /**
   * El programa al que pertenece el contrato («Plan individual», «Skandia Ahorro Colectivo»…), como en las fichas del
   * acompañamiento en el retiro; `ayuda` dice de dónde sale. null o ausente si no llegó
   */
  programa?: { nombre: string; ayuda: string } | null | undefined;
  seleccionable: boolean;
  /** Por qué no se puede marcar */
  motivo?: string | undefined;
}

/** "PLAN INDIVIDUAL" → "Plan individual"; los que ya vienen en mayúsculas y minúsculas quedan igual */
export function nombrePrograma(programa: string): string {
  const p = programa.trim().replace(/\s+/g, ' ');
  return p === p.toUpperCase() ? p.charAt(0) + p.slice(1).toLowerCase() : p;
}

/**
 * El programa del contrato como en las fichas del acompañamiento en el retiro: el nombre que trae Contigo; sin él,
 * individual o institucional (`tipo`); sin nada de eso, el código del plan que entrega Contigo. null si no llegó nada
 */
export function programaDe(
  programa: string | null | undefined,
  plan: string | null,
  tipo?: 'individual' | 'institucional' | null,
): FilaContrato['programa'] {
  const nombre = programa?.trim();
  if (nombre)
    return {
      nombre: nombrePrograma(nombre),
      ayuda: `Programa del contrato${tipo ? ` (${tipo})` : ''}, según el detalle del contrato en Contigo.`,
    };
  if (tipo)
    return {
      nombre: tipo === 'individual' ? 'Programa individual' : 'Programa institucional',
      ayuda: 'Contigo no entregó el nombre del programa, solo si es individual o institucional.',
    };
  if (plan?.trim())
    return {
      nombre: `Plan ${plan.trim()}`,
      ayuda: 'Código del plan en Contigo: el nombre del programa no llegó.',
    };
  return null;
}

export const MOTIVO_NO_SELECCIONABLE =
  'Se ve para el contexto: esta revisión no explora alternativas en este producto.';

/** Las filas de «Lo que tiene en Skandia»: cada contrato con el saldo de sus portafolios y su perfil registrado */
export function filasContratos(
  pos: Pick<PosicionesCliente, 'contratos' | 'posiciones'>,
  perfil: PerfilEstrategia | null | undefined,
): FilaContrato[] {
  const perfiles = new Map(
    (perfil?.contratos.estado === 'ok' ? perfil.contratos.datos : []).map((c) => [c.numero, c]),
  );
  const lista: ContratoContigo[] = pos.contratos?.estado === 'ok' ? pos.contratos.datos : [];
  return lista.map((c) => {
    const enPos = pos.posiciones.filter((p) => p.contrato === c.numero);
    return {
      numero: c.numero,
      producto: c.producto,
      nombre: c.nombre,
      saldo: enPos.length ? totalDe(enPos) : c.saldo,
      detalle: detallePerfil(perfiles.get(c.numero)),
      programa: programaDe(c.programa, c.plan),
      seleccionable: seleccionable(c.producto),
      motivo: MOTIVO_NO_SELECCIONABLE,
    };
  });
}

/** El saldo de los contratos marcados (para el avance del objetivo) */
export const saldoMarcado = (
  pos: Pick<PosicionesCliente, 'posiciones'>,
  marcados: readonly string[] | null,
) => totalDe(deLosContratos(pos.posiciones, marcados ?? []));

/** Marca o desmarca una confirmación */
export function alternarConfirmado(
  confirmados: readonly string[] | undefined,
  id: string,
): string[] {
  const s = new Set(confirmados ?? []);
  if (s.has(id)) s.delete(id);
  else s.add(id);
  return [...s];
}

/** Lo que te contó el cliente: hasta 600 caracteres */
export const MAX_NOTA_CLIENTE = 600;

export const TEXTOS_PARTE_CLIENTE = {
  contratosTitulo: 'Lo que tiene en Skandia',
  contratosAyuda:
    'Elige el contrato sobre el que vas a armar la estrategia: Composición y desempeño, Armar estrategia y Cierre usan solo ese. Las pensiones obligatorias y las cesantías se ven, pero esta revisión no explora alternativas en ellas.',
  consultandoContratos: 'Consultando sus contratos en Contigo…',
  errorContratos: 'No se pudieron consultar sus contratos',
  /** El mensaje de la sección de contratos que no llegó */
  textoErrorContratos: (mensaje: string) => `${mensaje} (contratos de Contigo).`,
  sinContratos: 'Contigo no entregó contratos para este cliente.',
  /** Tiene contratos, pero ninguno de Multifund: la estrategia se arma sobre uno de ellos */
  sinMultifund: 'No tiene contratos de Multifund para armar la estrategia.',
  marcaUno: 'Elige un contrato para revisar sus alternativas.',
  fuenteContratos:
    'Contigo: contratos, programa, saldos de los portafolios y perfil registrado de cada contrato',
  prefijoFuente: 'saldos al',
  objetivoTitulo: 'Objetivo del cliente',
  objetivoAyuda:
    'Opcional: crea con el cliente su objetivo. Por ahora queda solo en esta conversación.',
  /** El aviso de «Objetivo del cliente» en «Muy pronto» (ESTADO_OBJETIVO_CLIENTE), en lugar de la ayuda y el formulario */
  objetivoMuyPronto:
    'Muy pronto podrás crear con el cliente su objetivo y ver su saldo de hoy frente a la meta.',
  confirmarTitulo: 'Confirmar con el cliente',
  confirmarAyuda: 'Marca lo que confirmes en la conversación: lo pendiente aparece en las claves.',
  notaCliente: 'Lo que te contó el cliente (opcional)',
} as const;

// --- La última Recomendación Profesional (UltimaRecomendacion) ---

export const CONSULTANDO_RECOMENDACIONES = 'Consultando sus Recomendaciones Profesionales…';
export const ETIQUETA_RECOMENDACION = 'Recomendación Profesional';

/** La línea de la última Recomendación Profesional y las demás, a un clic */
export type UltimaRecomendacion =
  /** El perfil del cliente no llegó */
  | { tipo: 'sin-respuesta'; texto: string }
  | {
      tipo: 'linea';
      /** Con tono de marca si hay una última */
      conUltima: boolean;
      /** «La última fue el 12 nov 2026» o por qué no hay */
      texto: string;
      /** « · finalizada · perfil moderado · mezcla …» (solo con la última) */
      detalle: string;
      /** «Ver las demás (n)»; null si no hay más */
      verDemas: string | null;
      demas: { id: string; texto: string; estado: string }[];
    };

export function ultimaRecomendacion(
  perfil: PerfilEstrategia | null | undefined,
): UltimaRecomendacion {
  if (!perfil)
    return {
      tipo: 'sin-respuesta',
      texto: 'No disponible · Recomendación Profesional: Contigo no respondió.',
    };
  const u = perfil.ultima;
  const historial: RecomendacionResumen[] =
    perfil.recomendaciones.estado === 'ok' ? perfil.recomendaciones.datos : [];
  const demas = u.estado === 'ok' ? historial.filter((r) => r.id !== u.datos.id) : historial;
  return {
    tipo: 'linea',
    conUltima: u.estado === 'ok',
    texto:
      u.estado === 'ok'
        ? `La última fue el ${fechaRecomendacion(u.datos.fecha)}`
        : u.estado === 'error'
          ? `No disponible · ${u.mensaje} (${u.servicio ?? 'Contigo'}).`
          : 'No tienes una Recomendación Profesional finalizada con este cliente.',
    detalle:
      u.estado === 'ok'
        ? [
            u.datos.estado,
            u.datos.perfil ? `perfil ${u.datos.perfil.toLowerCase()}` : null,
            u.datos.mezclaAsignada ? `mezcla ${u.datos.mezclaAsignada}` : null,
          ]
            .filter(Boolean)
            .map((x) => ` · ${x}`)
            .join('')
        : '',
    verDemas: demas.length > 0 ? `Ver las demás (${demas.length})` : null,
    demas: demas.map((r) => ({
      id: r.id,
      texto: `${r.folio ?? 'Sin folio'} · ${fechaRecomendacion(r.fecha)}`,
      // La decisión del cliente solo con la recomendación aprobada, con los textos de Legal
      estado:
        [r.estado, textoDecisionCliente(r.estado, r.decisionCliente)].filter(Boolean).join(' · ') ||
        '—',
    })),
  };
}
