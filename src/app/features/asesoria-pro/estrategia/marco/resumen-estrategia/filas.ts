// Lo que la tarjeta «Resumen» muestra de cada parte (las `filas` de cada bloque del journey en el laboratorio de Lovable)
import { DECISIONES, ParteId } from '../../constants/textos';
import { ValorAlternativas, ValorCliente, ValorConversacion } from '../../interfaces/valores';
import { CONFIRMACIONES } from '../../logica/estrategia/claves';
import { TIPOS_GESTION } from '../../logica/estrategia/propuesta';
import { DecisionRegistrada, EstadoEstrategia } from '../../state/estrategia.store';

export interface FilaResumen {
  etiqueta: string;
  /** null: «Por definir» */
  valor: string | null;
}

export const ETIQUETA_INVESTED = 'Estrategia Invested de Skandia';

/** «16 nov 2026» (fmtDate del laboratorio) */
export function fechaLarga(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Lo elegido en Alternativas, en una línea corta (Resumen) */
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

export const etiquetaDecision = (code: string): string =>
  DECISIONES.find((d) => d.code === code)?.label ?? code;

export function filasCliente(v: ValorCliente): FilaResumen[] {
  return [
    { etiqueta: 'Contratos', valor: v.contratos?.length ? v.contratos.join(', ') : null },
    { etiqueta: 'Objetivo', valor: v.objetivo?.nombre ?? null },
    {
      etiqueta: 'Confirmado con el cliente',
      valor: `${(v.confirmados ?? []).length} de ${CONFIRMACIONES.length}`,
    },
  ];
}

export function filasConversacion(v: ValorConversacion): FilaResumen[] {
  const n = (v.usadas ?? []).length;
  return [{ etiqueta: 'Claves para llevar', valor: n ? String(n) : null }];
}

export function filasDecision(d: DecisionRegistrada | null): FilaResumen[] {
  return [
    { etiqueta: 'Decisión', valor: d ? etiquetaDecision(d.codigoDecision) : null },
    ...(d?.fechaSeguimiento
      ? [{ etiqueta: 'Seguimiento', valor: fechaLarga(d.fechaSeguimiento) }]
      : []),
  ];
}

/** Las filas de una parte con el estado del journey */
export function filasDe(id: ParteId, st: EstadoEstrategia): FilaResumen[] {
  switch (id) {
    case 'cliente':
      return filasCliente(st.cliente);
    case 'portafolio':
      return [
        { etiqueta: 'Portafolio', valor: st.visitadas.includes('portafolio') ? 'Revisado' : null },
      ];
    case 'alternativas':
      return [{ etiqueta: 'Alternativa', valor: resumenAlternativas(st.alternativas) }];
    case 'conversacion':
      return filasConversacion(st.conversacion);
    case 'decision':
      return filasDecision(st.registrada);
  }
}
