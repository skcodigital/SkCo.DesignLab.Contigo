// Lógica del camino «Autogestión» de Alternativas (Autogestion de Wealth Navigator, 1 de diciembre de 2026), como
// «Gestiona tus inversiones» del portal de clientes: sólo ejecución, sin análisis de conveniencia ni Recomendación
// Profesional. Primero el tipo de gestión (total, parcial o de aportes futuros, como el portal) y después el constructor:
// portafolios Skandia con sus porcentajes, la composición resultante frente a hoy y la gráfica histórica de las dos. Es
// una distribución hipotética para la conversación: la decide el cliente y no es una orden. Sin la plantilla.
import type { FondoSkandia } from '../../interfaces/estrategia';
import { fmtP0 } from '../portafolios/analisis-ficha';
import { fmtPesosCorto } from '../portafolios/formato';
import { ordenPrincipales, sePuedeAgregar } from '../portafolios/principales';
import type { DatosAlternativas } from './alternativas';
import { refPortafolio } from './comparador';
import type { FondoAbierto } from './detalle-fondo';
import {
  partesIguales,
  pesosResultantes,
  pesosValidos,
  redondear,
  sumaPesos,
  TIPOS_GESTION,
  type Pesos,
  type TipoGestion,
} from './propuesta';
import { familias } from './reparto';

/** La propuesta con la que arranca cada tipo de gestión */
export function propuestaInicial(tipo: TipoGestion, hoy: Pesos, parcial: string | null): Pesos {
  if (tipo === 'total') return redondear(hoy);
  if (tipo === 'parcial') return parcial ? { [parcial]: 100 } : {};
  // Aportes futuros: arranca con la distribución de hoy, como el monitor, para que el resultado se vea desde el inicio
  return redondear(hoy);
}

/** Mismos portafolios con los mismos pesos (los que están en 0 no cuentan) */
const mismosPesos = (a: Pesos, b: Pesos) =>
  [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => Math.abs((a[k] ?? 0) - (b[k] ?? 0)) < 0.001);

/**
 * La estrategia armada es igual a la de hoy: en la parcial, sin portafolio o con él al 100 %; en las otras, la
 * distribución de hoy. Sin cambios, la presentación de resultados se bloquea y el Cierre marca «Sin cambios».
 */
export function sinCambiosAutogestion(
  gestion: TipoGestion | null,
  parcial: string | null,
  propuesta: Pesos,
  hoy: Pesos,
): boolean {
  if (!gestion) return true;
  if (gestion === 'parcial') return !parcial || !Object.keys(propuesta).length || mismosPesos(propuesta, { [parcial]: 100 });
  return !Object.keys(propuesta).length || mismosPesos(propuesta, redondear(hoy));
}

/** El nombre de cada portafolio de una distribución, para el resumen de cierre */
export const nombresDe = (p: Pesos, nombres: (id: string) => string): Record<string, string> =>
  Object.fromEntries(Object.keys(p).map((id) => [id, nombres(id)]));

/**
 * Lo que el cliente tiene hoy en un portafolio, para su detalle: saldo y parte de lo marcado; la TIR solo si está en
 * un solo contrato (la de varios contratos la consolida Contigo y está en Portafolio)
 */
export function fondoAbierto(
  d: Pick<DatosAlternativas, 'diagnostico'>,
  id: string,
  nombre: string,
  hoy: Pesos,
  saldos: Record<string, number>,
): FondoAbierto {
  const clave = id.toUpperCase();
  const posiciones = d.diagnostico.pos.posiciones.filter(
    (p) => p.portafolio.toUpperCase() === clave,
  );
  const saldo = saldos[clave];
  return {
    id: clave,
    nombre,
    producto: posiciones[0]?.producto ?? null,
    delCliente:
      saldo && saldo > 0
        ? {
            saldo,
            pct: hoy[clave] ?? null,
            tirPct: posiciones.length === 1 ? posiciones[0]!.tirPct : null,
            periodoTir: 'en los últimos 12 meses',
          }
        : null,
  };
}

/**
 * Lo que se simula con la distribución: en gestión parcial, lo que queda en el contrato (lo mismo que mide el
 * termómetro)
 */
export const evaluarDistribucion =
  (gestion: TipoGestion | null, hoy: Pesos, parcial: string | null) =>
  (p: Pesos): Pesos =>
    gestion === 'parcial' ? (pesosResultantes('parcial', hoy, p, parcial) ?? p) : p;

export const TITULO_TIPO_GESTION = 'Arma la estrategia';
export const AYUDA_TIPO_GESTION =
  'Los mismos tipos que el cliente ve en «Gestión de portafolios» del portal de clientes.';
export { TIPOS_GESTION };

/** El cambio al elegir un tipo de gestión: arranca con su propuesta inicial */
export function cambioDeGestion(
  tipo: TipoGestion,
  hoy: Pesos,
  parcial: string | null,
  nombres: (id: string) => string,
): { gestion: TipoGestion; propuesta: Pesos; nombres: Record<string, string> } {
  const p = propuestaInicial(tipo, hoy, tipo === 'parcial' ? parcial : null);
  return { gestion: tipo, propuesta: p, nombres: nombresDe(p, nombres) };
}

export const TITULO_PARCIAL = '¿Qué portafolio rebalancea?';
export const AYUDA_PARCIAL =
  'Su saldo se reparte según la distribución que armes; los demás portafolios quedan igual.';
export const ARIA_PARCIAL = 'Portafolio a rebalancear';

/** Los portafolios de hoy para la gestión parcial, del más grande al más pequeño: «$12,3 M · 25 %» */
export const opcionesParcial = (
  hoy: Pesos,
  saldos: Record<string, number>,
  nombres: (id: string) => string,
) =>
  Object.entries(hoy)
    .sort((a, b) => b[1] - a[1])
    .map(([id, pct]) => ({
      id,
      nombre: nombres(id),
      detalle: `${fmtPesosCorto(saldos[id] ?? null)} · ${fmtP0(pct)}`,
    }));

/** El cambio al elegir el portafolio que se rebalancea: todo a él */
export const cambioDeParcial = (id: string, nombres: (id: string) => string) => ({
  parcial: id,
  propuesta: { [id]: 100 } as Pesos,
  nombres: { [id]: nombres(id) },
});

/** Ya se puede armar la distribución: hay tipo de gestión y, en la parcial, portafolio */
export const listoParaDistribuir = (gestion: TipoGestion | null, parcial: string | null) =>
  !!gestion && (gestion !== 'parcial' || !!parcial);

export function tituloDistribucion(gestion: TipoGestion, nombreParcial: string | null): string {
  return gestion === 'aportes'
    ? 'Distribución de sus próximos aportes'
    : gestion === 'parcial'
      ? `Nueva distribución de ${nombreParcial ?? ''}`
      : 'Nueva distribución de sus portafolios';
}
export const AYUDA_DISTRIBUCION =
  'Agrega portafolios Skandia y ponles un porcentaje: deben sumar 100 %. Confirma que cada portafolio esté disponible en el plan del cliente.';

/** El calibrador se ve abierto, fuera de solo lectura, con una distribución válida de más de un portafolio */
export const calibradorVisible = (calibrando: boolean, readOnly: boolean, propuesta: Pesos) =>
  calibrando && !readOnly && pesosValidos(propuesta) && Object.keys(propuesta).length > 1;

/** Lo que va al resultado de la distribución; null mientras no sume 100 % */
export function resultadoAutogestion(
  gestion: TipoGestion,
  hoy: Pesos,
  propuesta: Pesos,
  parcial: string | null,
): { propuesta: Pesos; titulo: string; tituloHoy: string; conCambios: boolean } | null {
  const resultantes = pesosResultantes(gestion, hoy, propuesta, parcial);
  if (!pesosValidos(propuesta) || !resultantes) return null;
  return {
    propuesta: gestion === 'aportes' ? propuesta : resultantes,
    titulo: gestion === 'aportes' ? 'Sus próximos aportes' : 'Con esta distribución',
    tituloHoy: gestion === 'aportes' ? 'Lo que tiene hoy (no cambia)' : 'Hoy',
    conCambios: gestion !== 'aportes',
  };
}

// --- El constructor ---

/** Un porcentaje escrito: entero entre 0 y 100 */
export const ponerPeso = (propuesta: Pesos, id: string, v: number): Pesos => ({
  ...propuesta,
  [id]: Math.max(0, Math.min(100, Math.round(v))),
});

export function quitarPeso(propuesta: Pesos, id: string): Pesos {
  const p = { ...propuesta };
  delete p[id];
  return p;
}

/** Un portafolio nuevo entra con lo que falta para 100 */
export const agregarPeso = (propuesta: Pesos, id: string): Pesos => ({
  ...propuesta,
  [id]: Math.max(0, 100 - sumaPesos(propuesta)),
});

export { partesIguales };

/**
 * Los portafolios del catálogo que se pueden agregar (FPV abiertos, especiales y CAT y FIC con valor de unidad en los
 * últimos 30 días hasta `hoy`): con la búsqueda y, si se pide, solo con ficha guardada. Los principales primero (por la
 * clasificación, el perfil y el nombre del catálogo, principales.ts) antes de recortar la lista.
 */
export function candidatosConstructor(
  d: Pick<DatosAlternativas, 'fondos' | 'fichas' | 'diagnostico'>,
  ids: readonly string[],
  texto: string,
  soloConFicha: boolean,
  hoy: string,
): FondoSkandia[] {
  const t = texto.trim().toLowerCase();
  const fondos = d.fondos.filter((f) => sePuedeAgregar(f, hoy));
  return ordenPrincipales(
    fondos,
    fondos,
    (f) => f.id,
    (f) => f.id,
  )
    .map((f) => ({ ...f, id: f.id.toUpperCase() }))
    .filter(
      (f) =>
        !ids.includes(f.id) &&
        (!t || `${f.nombre} ${f.id}`.toLowerCase().includes(t)) &&
        (!soloConFicha ||
          d.fichas.analizadas.has(f.id) ||
          d.diagnostico.fichas.analizadas.has(f.id)),
    )
    .slice(0, t ? 12 : 6);
}

/** «Renta fija · perfil moderado»; «—» sin nada */
export const detalleCandidato = (f: Pick<FondoSkandia, 'clasificacion' | 'perfil'>) =>
  [f.clasificacion, f.perfil ? `perfil ${f.perfil.toLowerCase()}` : null]
    .filter(Boolean)
    .join(' · ') || '—';

/** «Renta variable 40 % · renta fija 60 %», o que no tiene ficha guardada */
export function composicionEnConstructor(d: Pick<DatosAlternativas, 'alternativa'>, id: string) {
  const a = d.alternativa(refPortafolio(id));
  const f = a && a.clase.sinDato < 99.99 ? familias(a.clase) : null;
  return f
    ? `Renta variable ${fmtP0(f.rentaVariable)} · renta fija ${fmtP0(f.rentaFija)}`
    : 'Sin ficha guardada: su composición queda «sin el dato»';
}

export const etiquetaHoyPeso = (pct: number) => `Hoy ${fmtP0(pct)}`;

/** Si suman 100 y el texto: «Suman 100 %», «Suman 80 %: faltan 20 %», «Suman 110 %: sobran 10 %» */
export function textoSuma(suma: number): { completa: boolean; texto: string } {
  const completa = Math.abs(suma - 100) < 0.01;
  return {
    completa,
    texto: completa
      ? 'Suman 100 %'
      : suma < 100
        ? `Suman ${fmtP0(suma)}: faltan ${fmtP0(100 - suma)}`
        : `Suman ${fmtP0(suma)}: sobran ${fmtP0(suma - 100)}`,
  };
}

export const tituloCalibrar = (propuesta: Pesos) =>
  pesosValidos(propuesta)
    ? 'Acomodar los porcentajes a un límite de volatilidad'
    : 'Los porcentajes deben sumar 100 % para calibrar';

export const TEXTOS_CONSTRUCTOR = {
  vacio: 'Agrega los portafolios de la distribución.',
  partesIguales: 'Repartir en partes iguales',
  calibrar: 'Calibrar',
  buscar: 'Agregar un portafolio Skandia',
  ariaBuscar: 'Buscar un portafolio para agregar',
  soloConFicha: 'Solo con ficha guardada',
  agregar: 'Agregar',
  sinCandidatos: 'No hay portafolios con esa búsqueda.',
  ariaPorcentaje: (nombre: string) => `Porcentaje en ${nombre}`,
  ariaQuitar: (nombre: string) => `Quitar ${nombre}`,
  verDetalle: (nombre: string) => `Ver el detalle de ${nombre}`,
} as const;
