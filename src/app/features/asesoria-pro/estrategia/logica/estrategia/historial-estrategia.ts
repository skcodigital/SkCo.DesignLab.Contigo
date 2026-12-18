// El resumen de una conversación de estrategia ya registrada, para el historial de Planeación Pro: lo que se eligió en
// cada parte del acompañamiento (motivo, contratos, estrategia armada, decisión del cliente, Recomendación
// Profesional, próximos pasos y notas).
import {
  DECISIONES,
  ESTADO_OBJETIVO_CLIENTE,
  MOTIVOS_MISION,
  PARTES_ESTRATEGIA,
  PROXIMOS_PASOS,
  type EstadoObjetivoCliente,
  type ParteId,
} from '../../constants/textos';
import type { EstadoEstrategia } from '../../state/estrategia.store';
import { objetivoGuardado } from './objetivo';
import { deIso, fNumerica } from '../../../utils/formato';

export interface DatoResumen {
  etiqueta: string;
  valor: string;
}

const PROCESO_RP = {
  portal: 'Se hará el proceso por su Portal Clientes',
  contigo: 'Se hará el proceso a través de la Recomendación Profesional de Contigo',
} as const;

const GESTION = {
  total: 'Gestión total',
  parcial: 'Gestión parcial',
  aportes: 'Gestión de aportes futuros',
} as const;

/** «FPV Skandia PRO 40 % · FPV Acciones USA 60 %», del mayor al menor */
function distribucion(pesos: Record<string, number>, nombres: Record<string, string> | undefined): string {
  return Object.entries(pesos)
    .filter(([, p]) => p > 0)
    .sort((a, b) => b[1] - a[1])
    // Sin el código técnico del nombre («FPV Acciones USA / FPV_USAAcciones» → «FPV Acciones USA»)
    .map(([id, p]) => `${(nombres?.[id] ?? id).split(' / ')[0]} ${Math.round(p)} %`)
    .join(' · ');
}

/** Lo que se armó en «Arma la estrategia» */
function estrategiaArmada(st: EstadoEstrategia): string | null {
  const a = st.alternativas;
  if (a.camino === 'invested')
    return a.mezcla ? `Invested · mezcla ${a.nombres?.[a.mezcla] ?? a.mezcla}` : 'Invested · sin mezcla elegida';
  if (a.camino === 'autogestion' && a.gestion) {
    const dist = distribucion(a.propuesta ?? {}, a.nombres);
    const parcial = a.gestion === 'parcial' && a.parcial ? ` de ${a.nombres?.[a.parcial] ?? a.parcial}` : '';
    return `Autogestión · ${GESTION[a.gestion]}${parcial}${dist ? `: ${dist}` : ''}`;
  }
  return null;
}

/** El resumen de lo elegido; vacío si la conversación aún no se registró */
export function resumenCierre(st: EstadoEstrategia): DatoResumen[] {
  const r = st.registrada;
  if (!r) return [];
  const decision = DECISIONES.find((d) => d.code === r.codigoDecision);
  const motivo = MOTIVOS_MISION.find((m) => m.id === st.motivo)?.label;
  const contratos = st.cliente.contratos ?? st.mision?.contratos ?? [];
  const pasos = r.codigosPasos
    .map((c) => PROXIMOS_PASOS.find((p) => p.code === c)?.label)
    .filter((x) => !!x) as string[];
  const datos: [string, string | null | undefined][] = [
    ['Registrado el', fNumerica(deIso(r.registradaEn))],
    ['Motivo', motivo],
    ['Contratos revisados', contratos.length ? contratos.join(', ') : null],
    ['Estrategia armada', estrategiaArmada(st)],
    ['Decisión del cliente', decision ? (decision.grupo === 'Sin cambios' ? `Sin cambios · ${decision.label}` : decision.label) : r.codigoDecision],
    ['Recomendación Profesional', st.decision.procesoRp ? PROCESO_RP[st.decision.procesoRp] : r.accion?.label],
    ['Próximos pasos', pasos.length ? pasos.join(' · ') : null],
    ['Reunión de seguimiento', r.fechaSeguimiento ? fNumerica(deIso(r.fechaSeguimiento)) : null],
    ['Notas', r.notas?.trim() || null],
  ];
  return datos.filter((d): d is [string, string] => !!d[1]).map(([etiqueta, valor]) => ({ etiqueta, valor }));
}

/** Un paso del acompañamiento en el resumen: lo que se eligió, con los portafolios y las listas aparte */
export interface PasoResumen {
  id: ParteId;
  n: number;
  titulo: string;
  filas: DatoResumen[];
  /** Armar estrategia (autogestión): los portafolios con su porcentaje, del mayor al menor */
  portafolios?: { nombre: string; pct: number }[];
  /** Cierre: los próximos pasos acordados */
  lista?: string[];
}

const CAMINO = { invested: 'Skandia Invested', autogestion: 'Autogestión' } as const;
const VENTANA = { '1a': '1 año', '3a': '3 años', '5a': '5 años' } as const;

/** «2026-12-16» → «16/12/2026»; otro formato, tal cual */
const fecha = (s: string | null | undefined): string | null =>
  !s ? null : /^\d{4}-\d{2}-\d{2}/.test(s) ? fNumerica(deIso(s.slice(0, 10))) : s;

const filas = (datos: [string, string | null | undefined][]): DatoResumen[] =>
  datos.filter((d): d is [string, string] => !!d[1]).map(([etiqueta, valor]) => ({ etiqueta, valor }));

/**
 * El resumen completo de una conversación registrada, paso por paso; vacío si aún no se registró. «Objetivo asociado»
 * solo con «Objetivo del cliente» en 'activo' (`estadoObjetivo`, por defecto ESTADO_OBJETIVO_CLIENTE)
 */
export function resumenPorPasos(
  st: EstadoEstrategia,
  estadoObjetivo: EstadoObjetivoCliente = ESTADO_OBJETIVO_CLIENTE,
): PasoResumen[] {
  const r = st.registrada;
  if (!r) return [];
  const a = st.alternativas;
  const o = objetivoGuardado(st.cliente.objetivo, estadoObjetivo);
  const f = st.decision.fuentes;
  const contratos = st.cliente.contratos ?? st.mision?.contratos ?? [];
  const decision = DECISIONES.find((d) => d.code === r.codigoDecision);
  const nombre = (id: string) => (a.nombres?.[id] ?? id).split(' / ')[0];
  const portafolios = Object.entries(a.propuesta ?? {})
    .filter(([, p]) => p > 0)
    .sort((x, y) => y[1] - x[1])
    .map(([id, p]) => ({ nombre: nombre(id), pct: Math.round(p) }));
  const objetivo = o
    ? [o.nombre, o.meta ? `meta $${o.meta.toLocaleString('es-CO')}` : '', o.fecha ? `al ${fecha(o.fecha)}` : '']
        .filter(Boolean)
        .join(' · ')
    : null;
  const pasos: Record<ParteId, Omit<PasoResumen, 'id' | 'n' | 'titulo'>> = {
    situacion: {
      filas: filas([
        ['Motivo de la revisión', MOTIVOS_MISION.find((m) => m.id === st.motivo)?.label],
        ['Contratos revisados', contratos.length ? contratos.join(', ') : null],
        ['Objetivo asociado', objetivo],
        ['Nota del cliente', st.cliente.notaCliente?.trim() || null],
      ]),
    },
    portafolio: {
      filas: filas([
        ['Saldos con corte al', fecha(f?.saldosAl)],
        ['Período de desempeño revisado', f?.cortes ? `Del ${fecha(f.cortes.desde)} al ${fecha(f.cortes.hasta)}` : null],
      ]),
    },
    alternativas: {
      filas: filas([
        ['Camino', a.camino ? CAMINO[a.camino] : 'No se armó una estrategia'],
        ['Mezcla elegida', a.camino === 'invested' ? (a.mezcla ? nombre(a.mezcla) : 'Sin mezcla elegida') : null],
        ['Tipo de gestión', a.camino === 'autogestion' && a.gestion ? GESTION[a.gestion] : null],
        ['Portafolio que se rebalancea', a.camino === 'autogestion' && a.gestion === 'parcial' && a.parcial ? nombre(a.parcial) : null],
        ['Resultados vistos a', a.camino ? VENTANA[a.ventana] : null],
      ]),
      ...(a.camino === 'autogestion' && portafolios.length ? { portafolios } : {}),
    },
    conversacion: {
      filas: filas([
        ['Claves llevadas a la conversación', st.conversacion.usadas.length ? String(st.conversacion.usadas.length) : 'Ninguna'],
        ['Notas de la conversación', st.conversacion.notas?.trim() || null],
      ]),
    },
    decision: {
      filas: filas([
        ['Decisión del cliente', decision ? (decision.grupo === 'Sin cambios' ? `Sin cambios · ${decision.label}` : decision.label) : r.codigoDecision],
        ['Recomendación Profesional', st.decision.procesoRp ? PROCESO_RP[st.decision.procesoRp] : r.accion?.label],
        ['Reunión de seguimiento', r.fechaSeguimiento ? fNumerica(deIso(r.fechaSeguimiento)) : null],
        ['Notas del cierre', r.notas?.trim() || null],
      ]),
      lista: r.codigosPasos.map((c) => PROXIMOS_PASOS.find((p) => p.code === c)?.label).filter((x) => !!x) as string[],
    },
  };
  return PARTES_ESTRATEGIA.map((p, i) => ({ id: p.id, n: i + 1, titulo: p.nombre, ...pasos[p.id] }));
}
