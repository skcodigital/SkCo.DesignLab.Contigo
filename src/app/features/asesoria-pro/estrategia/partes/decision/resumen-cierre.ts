// El resumen que queda registrado al cerrar (como en el laboratorio de Lovable): lo que aporta
// cada parte en su orden (el `cierre` de cada bloque), las partes conversadas, la decisión, los próximos pasos, el
// seguimiento y las notas. Sin la plantilla.
import {
  DECISIONES,
  ESTADO_OBJETIVO_CLIENTE,
  MOTIVOS_MISION,
  ParteId,
  PROXIMOS_PASOS,
  TEXTOS_ESTRATEGIA,
  type EstadoObjetivoCliente,
} from '../../constants/textos';
import type { ObjetivoRevision } from '../../interfaces/valores';
import { CONFIRMACIONES } from '../../logica/estrategia/claves';
import { objetivoGuardado } from '../../logica/estrategia/objetivo';
import { lineaAlternativas } from '../../logica/estrategia/parte-alternativas';
import {
  lineaFuentes,
  requiereRecomendacion,
  TEXTO_PENDIENTE_RP,
} from '../../logica/estrategia/parte-decision';
import { fmtFecha } from '../../logica/portafolios/formato';
import type { CierreInput, EstadoEstrategia } from '../../state/estrategia.store';

/** Una línea del resumen: «etiqueta: valor» */
export interface SeccionCierre {
  label: string;
  value: string;
}

/** El nombre de cada parte en el resumen: el de su etapa en la versión 1 del journey */
export const ETAPAS_CIERRE: Record<ParteId, string> = {
  situacion: 'Motivo de la revisión',
  portafolio: 'Composición del contrato',
  alternativas: 'Alternativas para analizar',
  conversacion: 'Claves para la conversación',
  decision: 'Decisión y seguimiento',
};

/** El aviso de «Enviar el resumen al cliente» */
export const RESUMEN_ENVIADO =
  'Resumen enviado al cliente. Queda registrado el envío; el envío real al cliente aún no está conectado.';

const pesosCortos = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });

/** «Vivienda · meta $ 200.000.000 para el 1 dic 2030» */
export const lineaObjetivo = (o: ObjetivoRevision) =>
  [
    o.nombre,
    o.meta ? `meta $ ${pesosCortos.format(o.meta)}` : null,
    o.fecha ? `para el ${fmtFecha(o.fecha.slice(0, 10))}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

/**
 * Las líneas del resumen con lo que dejó cada parte y lo que se va a registrar. «Objetivo» solo con «Objetivo del
 * cliente» en 'activo' (`estadoObjetivo`, por defecto ESTADO_OBJETIVO_CLIENTE)
 */
export function seccionesCierre(
  st: Pick<
    EstadoEstrategia,
    'cliente' | 'alternativas' | 'conversacion' | 'decision' | 'visitadas'
  > &
    Partial<Pick<EstadoEstrategia, 'motivo' | 'mision'>>,
  input: CierreInput,
  estadoObjetivo: EstadoObjetivoCliente = ESTADO_OBJETIVO_CLIENTE,
): SeccionCierre[] {
  const { cliente: c, decision: v } = st;
  const objetivo = objetivoGuardado(c.objetivo, estadoObjetivo);
  const hechos = CONFIRMACIONES.filter((x) => (c.confirmados ?? []).includes(x.id)).map((x) =>
    x.label.toLowerCase(),
  );
  const alternativa = lineaAlternativas(st.alternativas);
  const usadas = (st.conversacion.usadas ?? []).length;
  const fuentes = lineaFuentes(v.fuentes);
  const visitadas = st.visitadas.map((id) => ETAPAS_CIERRE[id]).join(' → ');
  const decision = DECISIONES.find((d) => d.code === input.codigoDecision)?.label;
  const pasos = PROXIMOS_PASOS.filter((n) => input.codigosPasos.includes(n.code)).map(
    (n) => n.label,
  );
  const linea = (label: string, value: string | null | undefined): SeccionCierre[] =>
    value ? [{ label, value }] : [];
  const motivo = MOTIVOS_MISION.find((m) => m.id === (st.motivo ?? st.mision?.motivo))?.label;
  return [
    // Situación
    ...linea('Motivo de la revisión', motivo),
    // Cliente
    ...linea('Contratos de la conversación', c.contratos?.length ? c.contratos.join(', ') : null),
    ...linea('Objetivo', objetivo ? lineaObjetivo(objetivo) : null),
    ...linea('Confirmado con el cliente', hechos.join('; ')),
    // Alternativas y Conversación
    ...linea('Alternativa para evaluar', alternativa),
    ...linea('Claves llevadas a la conversación', usadas ? String(usadas) : null),
    // Decisión
    ...linea(
      'Recomendación Profesional',
      requiereRecomendacion(DECISIONES.find((d) => d.code === v.decision))
        ? v.rp
          ? `Vinculada (${v.rp.folio ?? 'sin folio'}, ${v.rp.estado ?? ''})`
          : TEXTO_PENDIENTE_RP
        : null,
    ),
    ...linea('Datos del análisis', fuentes),
    { label: 'Alcance', value: TEXTOS_ESTRATEGIA.alcance },
    // Lo que se registra
    ...linea('Etapas conversadas', visitadas),
    ...linea('Decisión del cliente', decision),
    ...linea('Próximos pasos', pasos.join('; ')),
    ...linea(
      'Seguimiento',
      input.fechaSeguimiento ? fmtFecha(input.fechaSeguimiento.slice(0, 10)) : null,
    ),
    ...linea('Notas', input.notas?.trim()),
  ];
}

/** El texto del resumen: el journey y el cliente, y una línea por sección */
export const textoCierre = (cliente: string, secciones: readonly SeccionCierre[]) =>
  [
    `${TEXTOS_ESTRATEGIA.titulo} · ${cliente}`,
    ...secciones.map((s) => `${s.label}: ${s.value}`),
  ].join('\n');
