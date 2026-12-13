/**
 * Lógica de «En qué está invertido» de Monitor (EnQueEstaInvertido, DonaComposicion y consulta.ts en Wealth
 * Navigator), que usa también el journey de estrategia: las fichas guardadas leídas con el análisis de la pantalla, el
 * fondo de cada parte, el centro de la torta, la barra por contrato y la nota de abajo. Sin la plantilla ni la consulta:
 * las fichas llegan ya guardadas.
 *
 * Vistas: Clase de activo, Clases agrupadas, Por portafolio, Calidad crediticia, Colombia o exterior y Moneda
 * (DIMENSIONES de composicion-cliente.ts).
 */
import type { FichasCliente } from '../../interfaces/contigo';
import type { Seccion } from '../../interfaces/seccion';
import { analizarFicha } from './analisis-ficha';
import { FONDO_SIN_FICHA, fondoRayas } from './colores';
import {
  SIN_FICHA,
  type ComposicionCliente,
  type ComposicionDeContrato,
  type FamiliaResumen,
  type FichaAnalizada,
  type Parte,
} from './composicion-cliente';
import { esInforme } from './ficha-tecnica';
import { fmtFecha, fmtPct, fmtPesos, fmtPesosCorto } from './formato';

/** Los portafolios sin repetir y en orden: la consulta no cambia al elegir o quitar contratos */
export const idsComposicion = (todos: readonly string[]) => [...new Set(todos)].sort();

/** Cada ficha guardada leída con el mismo análisis de la pantalla; vacío si la consulta no trajo fichas */
export function fichasAnalizadas(
  s: Seccion<FichasCliente> | undefined | null,
): Map<string, FichaAnalizada> {
  const m = new Map<string, FichaAnalizada>();
  if (s?.estado === 'ok')
    for (const f of s.datos.fichas)
      m.set(f.portafolio, {
        corte: f.ficha.corte,
        analisis: analizarFicha(f.ficha),
        informe: esInforme(f.ficha),
      });
  return m;
}

export interface ContratoInvertido {
  numero: string;
  nombre: string;
  color: string;
  /** Con el nombre para leer del portafolio, para la vista «Por portafolio» */
  portafolios: { id: string; saldo: number | null; nombre?: string }[];
}

/** Fondo CSS de una parte: rayado si no tiene ficha, rayas de dos colores o su color */
export const fondoDe = (p: Pick<Parte, 'id' | 'color' | 'rayas'>) =>
  p.id === SIN_FICHA ? FONDO_SIN_FICHA : p.rayas ? fondoRayas(p.rayas) : p.color;

export const TITULO_EN_QUE_ESTA_INVERTIDO = 'En qué está invertido';

/** La ayuda bajo el título: «Por portafolio» solo usa los saldos */
export const ayudaEnQueEstaInvertido = (porPortafolio: boolean) =>
  porPortafolio
    ? 'El saldo de cada portafolio, sumado en los contratos elegidos.'
    : 'El saldo de cada portafolio repartido según su ficha técnica (o su informe mensual, si no tiene ficha), sumado en los contratos elegidos.';

export const CONSULTANDO_FICHAS = 'Consultando las fichas técnicas guardadas…';

export const ERROR_EN_QUE_ESTA_INVERTIDO = 'No se pudo consultar en qué está invertido';

/** El texto del aviso cuando la consulta de las fichas falla */
export const textoErrorFichas = (e: { mensaje: string; servicio?: string }) =>
  `${e.mensaje.replace(/\.$/, '')} (${e.servicio ?? 'fichas técnicas guardadas'}).`;

/** Ningún portafolio tiene su documento guardado */
export const SIN_FICHAS_GUARDADAS = {
  titulo: 'Sin fichas técnicas guardadas',
  texto:
    'Ninguno de estos portafolios tiene su ficha técnica o su informe mensual guardado todavía: un administrador los lee desde «Fichas técnicas». Mientras tanto, la composición de cada portafolio está en su detalle, pestaña «En qué invierte».',
} as const;

/** No hay nada que mostrar: sin portafolios o, con las fichas (o en «Por portafolio»), sin saldo */
export const sinComposicion = (
  ids: readonly string[],
  c: Pick<ComposicionCliente, 'portafolios'>,
  listo: boolean,
) => !ids.length || (listo && c.portafolios === 0);

/**
 * Relleno de cada parte en la torta: el patrón rayado de lo que no tiene ficha, el patrón de dos colores o su color.
 * `patron` es el id del patrón (único en la página); el de dos colores es `${patron}-${p.id}`.
 */
export const rellenoDona = (p: Pick<Parte, 'id' | 'color' | 'rayas'>, patron: string) =>
  p.id === SIN_FICHA ? `url(#${patron})` : p.rayas ? `url(#${patron}-${p.id})` : p.color;

/** Las partes se apagan cuando el cursor está sobre otra (opacidad 0,3 en la torta) */
export const opacidadDona = (id: string, activa: string | null) =>
  activa !== null && activa !== id ? 0.3 : 1;

/** Un renglón del centro de la torta con las clases agrupadas: «−5,0 %» con su signo si es negativo */
export const pctFamilia = (f: Pick<FamiliaResumen, 'pct'>) =>
  f.pct < 0 ? `−${fmtPct(-f.pct)}` : fmtPct(f.pct);

/** El centro de la torta sin las clases agrupadas: «en 3 portafolios» */
export const textoPortafolios = (n: number) => `en ${n} ${n === 1 ? 'portafolio' : 'portafolios'}`;

/** Lo que dice el centro de la torta: la parte bajo el cursor o el total */
export type CentroDona =
  | { tipo: 'parte'; pct: string; nombre: string; valor: string | null }
  | {
      tipo: 'total';
      valor: string | null;
      /** Todas las clases agrupadas y lo que no se reparte (suman 100 %, como la torta) */
      familias: { id: string; pct: string; nombre: string }[] | null;
      /** «en 3 portafolios» cuando no hay familias */
      portafolios: string | null;
    };

/** `conPesos` en false deja la torta solo en porcentajes (una distribución de aportes futuros no tiene saldo) */
export function centroDona(
  c: ComposicionCliente,
  familias: FamiliaResumen[] | null,
  activa: string | null,
  conPesos = true,
): CentroDona {
  const parte = c.partes.find((p) => p.id === activa) ?? null;
  if (parte)
    return {
      tipo: 'parte',
      pct: fmtPct(parte.pct),
      nombre: parte.nombre,
      valor: conPesos ? fmtPesosCorto(parte.valor) : null,
    };
  return {
    tipo: 'total',
    valor: conPesos ? fmtPesosCorto(c.total) : null,
    familias: familias
      ? familias.map((f) => ({ id: f.id, pct: pctFamilia(f), nombre: f.nombre }))
      : null,
    portafolios: familias ? null : textoPortafolios(c.portafolios),
  };
}

/** Con más de un contrato con saldo se muestra la barra de cada uno */
export const conVariosContratos = (c: ComposicionCliente) =>
  c.contratos.filter((x) => x.total > 0).length > 1;

/** La etiqueta accesible de la barra de un contrato */
export const etiquetaBarraContrato = (x: ComposicionDeContrato) =>
  `${x.nombre}: ${x.partes
    .filter((p) => p.valor > 0)
    .map((p) => `${p.nombre} ${fmtPct(p.pct)}`)
    .join(', ')}`;

/** A la derecha del contrato: la parte bajo el cursor o el total del contrato */
export const detalleContrato = (x: ComposicionDeContrato, visto: Parte | null) =>
  visto
    ? `${visto.nombre} · ${fmtPct(visto.pct)} · ${fmtPesosCorto(visto.valor)}`
    : fmtPesosCorto(x.total);

/** La nota bajo la composición: posiciones negativas (si las hay) y de dónde sale */
export function notaComposicion(
  c: ComposicionCliente,
  saldoAl: string | null,
): { negativas: string | null; texto: string } {
  if (c.dimension === 'portafolio')
    return {
      negativas: null,
      texto: `El saldo de cada portafolio${saldoAl ? ` al ${fmtFecha(saldoAl)}` : ''} en los contratos elegidos, sin abrirlo por clase de activo: no necesita la ficha técnica. Un portafolio que está en varios contratos suma su saldo en todos. Los seis portafolios más grandes del cliente llevan color propio; los demás van juntos en «Otros portafolios».`,
    };
  const cortes = c.cortes
    ? c.cortes.desde === c.cortes.hasta
      ? `corte ${fmtFecha(c.cortes.hasta)}`
      : `cortes del ${fmtFecha(c.cortes.desde)} al ${fmtFecha(c.cortes.hasta)}`
    : null;
  const negativas =
    c.negativas.length > 0
      ? `Además, posiciones netas negativas (no caben en la torta): ${c.negativas
          .map((p) => `${p.nombre} ${fmtPesos(p.valor)} (${fmtPct(p.pct)})`)
          .join(', ')}.`
      : null;
  const informe =
    c.conInforme > 0
      ? ` o, en ${c.conInforme === 1 ? 'el que no tiene' : `los ${c.conInforme} que no tienen`}, su informe mensual`
      : '';
  const sinDato =
    c.sinDato.valor > 0
      ? `; ${fmtPesos(c.sinDato.valor)} ${
          c.sinDato.soloSinFicha
            ? 'no tienen documento guardado'
            : c.conFicha === c.portafolios
              ? 'están en portafolios cuyo documento no trae ese dato'
              : 'no tienen documento guardado o su documento no trae ese dato'
        } y no se reparten`
      : '';
  const moneda =
    c.dimension === 'moneda'
      ? ' La moneda solo la publican los informes mensuales (obligatorias, cesantías y alternativos), sin contar la cobertura cambiaria.'
      : '';
  return {
    negativas,
    texto: `Según la última ficha técnica guardada de cada portafolio${informe}${cortes ? ` (${cortes})` : ''}, con el saldo${saldoAl ? ` al ${fmtFecha(saldoAl)}` : ''}. ${c.conFicha} de ${c.portafolios} ${c.portafolios === 1 ? 'portafolio tiene' : 'portafolios tienen'} documento guardado${sinDato}. Las partes son las de cada documento, llevadas al 100 % para repartir el saldo; un administrador los lee una vez al mes.${moneda}`,
  };
}
