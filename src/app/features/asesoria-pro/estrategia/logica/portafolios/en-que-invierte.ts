/**
 * Lógica de la pestaña «En qué invierte» del detalle de un portafolio en Monitor (EnQueInvierte, ComposicionFicha,
 * PrincipalesFicha, DesempenoFicha y PiezasFicha en Wealth Navigator), que usa también el journey de estrategia: su
 * composición, calidad, concentración y desempeño con unas claves para la conversación. Sin la plantilla.
 *
 * En el DesignLab solo existe la ficha guardada (la ficha técnica o, si no tiene, el informe mensual, que un
 * administrador lee una vez al mes): no hay registro documental ni lector de PDF, así que los botones para abrir el
 * PDF y la lectura en el momento no se portan.
 */
import type { FichaGuardada } from '../../interfaces/contigo';
import type { FichaTecnica, PeriodoFicha } from '../../interfaces/ficha-tecnica';
import {
  calidadDe,
  fmtP0,
  fmtP2,
  grupoDe,
  monedaDe,
  NOMBRE_CALIDAD,
  NOMBRE_MONEDA,
  REGLA_PERFIL,
  type AnalisisFicha,
} from './analisis-ficha';
import {
  COLOR_CALIDAD,
  COLOR_GRUPO_CLASE,
  COLOR_MONEDA,
  COLOR_ZONA,
  fondoGrupoClase,
} from './colores';
import { esInforme, PERIODOS_FICHA } from './ficha-tecnica';
import { fmtFecha, fmtPesos, fmtPesosCorto } from './formato';

export const BUSCANDO_FICHA = 'Buscando la ficha técnica del portafolio…';

/** Sin documento guardado */
export const SIN_FICHA_NI_INFORME = {
  titulo: 'Sin ficha técnica ni informe mensual',
  texto: 'Contigo no tiene ficha técnica ni informe mensual registrados para este portafolio.',
} as const;

/** De dónde salió el texto de la ficha guardada: «ficha técnica de Skandia que un administrador leyó el … y quedó guardada» */
export function fuenteGuardada(guardada: Pick<FichaGuardada, 'leidaEn' | 'ficha'>): string {
  const leida = guardada.leidaEn ? ` el ${fmtFecha(guardada.leidaEn.slice(0, 10))}` : '';
  const informe = esInforme(guardada.ficha);
  const documento = informe ? 'informe mensual' : 'ficha técnica';
  return `${documento} de Skandia que un administrador leyó${leida} y quedó ${informe ? 'guardado' : 'guardada'}`;
}

/** El encabezado: el nombre de la ficha o, si no lo trae, el del portafolio */
export const nombreFicha = (ficha: Pick<FichaTecnica, 'nombre'>, portafolio: string) =>
  ficha.nombre ?? portafolio;

/** «Ficha técnica · corte 31 oct 2026» o «Informe mensual (no tiene ficha técnica) · …» */
export const subtituloFicha = (ficha: Pick<FichaTecnica, 'tipoDocumento'>, corte: string | null) =>
  `${esInforme(ficha) ? 'Informe mensual (no tiene ficha técnica)' : 'Ficha técnica'}${corte ? ` · corte ${fmtFecha(corte)}` : ''}`;

export const PARTES_NO_LEIDAS = 'Partes que no se pudieron leer';

/** La nota al pie: de dónde salen las cifras */
export function notaFuente(ficha: Pick<FichaTecnica, 'tipoDocumento'>, fuente: string): string {
  const informe = esInforme(ficha);
  return `Del texto ${informe ? 'del' : 'de la'} ${fuente}: las cifras son las ${informe ? 'del informe' : 'de la ficha'}; los grupos, el perfil y las claves se arman con esas cifras. La rentabilidad pasada no garantiza rentabilidades futuras.`;
}

// --- Piezas (PiezasFicha) ---

export interface Segmento {
  id: string;
  nombre: string;
  pct: number;
  color: string;
}

/** Un porcentaje de la ficha: «< 0,01 %» cuando así viene */
export const pctFicha = (p: { pct: number; menor?: true }) =>
  p.menor ? `< ${fmtP2(p.pct)}` : fmtP2(p.pct);

/**
 * Barra apilada de una composición: cada tramo con el ancho de su parte entre las positivas (los negativos, como los
 * derivados, se ven en la lista). null si no hay nada positivo.
 */
export function barraComposicion(
  segmentos: readonly Segmento[],
  etiqueta: string,
): { etiqueta: string; tramos: (Segmento & { titulo: string })[] } | null {
  const positivos = segmentos.filter((s) => s.pct > 0);
  const total = positivos.reduce((t, s) => t + s.pct, 0);
  if (total <= 0) return null;
  return {
    etiqueta: `${etiqueta}: ${positivos.map((s) => `${s.nombre} ${fmtP2(s.pct)}`).join(', ')}`,
    tramos: positivos.map((s) => ({ ...s, titulo: `${s.nombre}: ${fmtP2(s.pct)}` })),
  };
}

// --- Composición (ComposicionFicha) ---

/** Una sección de la composición: su barra y la lista como viene en el documento (plegada) */
export interface SeccionComposicion {
  id: 'clases' | 'calidad' | 'moneda' | 'zona';
  titulo: string;
  ayuda: string;
  /** El perfil por la composición, con la regla en el título (solo en clases de activo) */
  perfil: { texto: string; titulo: string } | null;
  etiquetaBarra: string;
  segmentos: Segmento[];
  /** La lista del documento: el botón para abrirla y sus filas; null si no se muestra */
  lista: {
    etiqueta: string;
    filas: { nombre: string; pct: number; menor?: true }[];
    color: ((nombre: string) => string) | null;
  } | null;
}

/**
 * En qué está invertido: las clases de activo agrupadas, la calidad crediticia, dónde están los emisores y, si el
 * documento es el informe mensual, la moneda
 */
export function seccionesComposicion(
  ficha: FichaTecnica,
  analisis: AnalisisFicha,
): SeccionComposicion[] {
  const zona = analisis.zona;
  const informe = esInforme(ficha);
  const documento = informe ? 'el informe' : 'la ficha';
  const deDocumento = informe ? 'del informe' : 'de la ficha';
  const localSinSeparar = analisis.grupos.some((g) => g.grupo === 'rf-local');
  const secciones: SeccionComposicion[] = [
    {
      id: 'clases',
      titulo: 'Clases de activo',
      ayuda: `Renta fija ${fmtP0(analisis.rentaFija)} · renta variable ${fmtP0(analisis.rentaVariable)}, según las clases ${deDocumento}.${localSinSeparar ? ' El informe no separa la renta fija local en deuda pública y privada.' : ''}`,
      perfil: analisis.perfil
        ? { texto: analisis.perfil, titulo: `Perfil por la composición. ${REGLA_PERFIL}` }
        : null,
      etiquetaBarra: 'Clases de activo',
      segmentos: analisis.grupos.map((g) => ({
        id: g.grupo,
        nombre: g.nombre,
        pct: g.pct,
        color: fondoGrupoClase(g.grupo),
      })),
      lista: {
        etiqueta: `Ver las clases como vienen en ${documento}`,
        filas: ficha.clases,
        color: null,
      },
    },
  ];
  if (analisis.calidad.length > 0)
    secciones.push({
      id: 'calidad',
      titulo: 'Calidad crediticia',
      ayuda: 'Según la calificación de cada inversión en la ficha.',
      perfil: null,
      etiquetaBarra: 'Calidad crediticia',
      segmentos: analisis.calidad.map((c) => ({
        id: c.id,
        nombre: NOMBRE_CALIDAD[c.id],
        pct: c.pct,
        color: COLOR_CALIDAD[c.id],
      })),
      lista: {
        etiqueta: `Ver las ${ficha.calificaciones.length} calificaciones`,
        filas: ficha.calificaciones,
        color: (n) => COLOR_CALIDAD[calidadDe(n)],
      },
    });
  if (analisis.monedas && ficha.monedas)
    secciones.push({
      id: 'moneda',
      titulo: 'Moneda',
      ayuda:
        'En qué moneda están las inversiones, sin contar la cobertura cambiaria, como lo publica el informe.',
      perfil: null,
      etiquetaBarra: 'Moneda',
      segmentos: analisis.monedas.map((m) => ({
        id: m.id,
        nombre: NOMBRE_MONEDA[m.id],
        pct: m.pct,
        color: COLOR_MONEDA[m.id],
      })),
      lista: {
        etiqueta: 'Ver las monedas como vienen en el informe',
        filas: ficha.monedas,
        color: (n) => COLOR_MONEDA[monedaDe(n)],
      },
    });
  if (zona)
    secciones.push({
      id: 'zona',
      titulo: analisis.zonaSegun === 'clase' ? 'Colombia o exterior' : 'Dónde están los emisores',
      ayuda:
        analisis.zonaSegun === 'clase'
          ? 'Local o del exterior, según el nombre de cada clase de activo del informe; sus alternativos y su liquidez no dicen la zona.'
          : 'Local o del exterior, según el sector económico de cada inversión.',
      perfil: null,
      etiquetaBarra: 'Local o del exterior',
      segmentos: [
        { id: 'local', nombre: 'Colombia', pct: zona.local, color: COLOR_ZONA.local },
        {
          id: 'internacional',
          nombre: 'Exterior',
          pct: zona.internacional,
          color: COLOR_ZONA.internacional,
        },
        ...(zona.sinDato > 0
          ? [
              {
                id: 'sin-dato',
                nombre: 'Sin dato',
                pct: zona.sinDato,
                color: COLOR_ZONA['sin-dato'],
              },
            ]
          : []),
      ],
      lista:
        analisis.zonaSegun === 'sector'
          ? {
              etiqueta: `Ver los ${ficha.sectores.length} sectores`,
              filas: ficha.sectores,
              color: null,
            }
          : null,
    });
  return secciones;
}

/** «Composición por indicador» (solo el informe mensual): a qué está atada cada parte */
export const COMPOSICION_POR_INDICADOR = {
  titulo: 'Composición por indicador',
  ayuda:
    'A qué está atada cada parte del portafolio (tasa fija, UVR, IPC, IBR, acciones…), como lo publica el informe.',
} as const;

/** El índice de referencia: su texto (ficha técnica sin componentes) o su mezcla; null si no se muestra */
export function indiceReferencia(ficha: FichaTecnica):
  | { tipo: 'texto'; titulo: string; ayuda: string; texto: string }
  | {
      tipo: 'componentes';
      titulo: string;
      ayuda: string;
      componentes: { nombre: string; pct: number; menor?: true }[];
    }
  | null {
  const indice = ficha.indiceReferencia;
  if (!indice) return null;
  if (indice.componentes.length > 0)
    return {
      tipo: 'componentes',
      titulo: 'Índice de referencia',
      ayuda: 'Contra qué se mide el portafolio: la mezcla que publica la ficha.',
      componentes: indice.componentes,
    };
  if (esInforme(ficha)) return null;
  return {
    tipo: 'texto',
    titulo: 'Índice de referencia',
    ayuda: 'Contra qué se mide el portafolio, como lo describe la ficha.',
    texto: indice.texto,
  };
}

// --- Principales inversiones (PrincipalesFicha) ---

export interface PrincipalesFicha {
  titulo: string;
  ayuda: string;
  /** El informe mensual no trae el tipo ni el sector de los emisores: sin el dato, la columna no sale */
  conTipo: boolean;
  conSector: boolean;
  filas: {
    emisor: string;
    tipo: string | null;
    sector: string | null;
    /** Color del tipo (su grupo de clases); el de «otras clases» si no lo trae */
    color: string;
    /** Ancho de la barrita frente al mayor, en % */
    ancho: number;
    pct: string;
    negativo: boolean;
  }[];
}

/** null si la ficha no trae principales inversiones */
export function principalesFicha(
  ficha: FichaTecnica,
  analisis: AnalisisFicha,
): PrincipalesFicha | null {
  if (ficha.principales.length === 0) return null;
  const { principal, cinco } = analisis.concentracion;
  const maximo = Math.max(...ficha.principales.map((p) => p.pct), 1);
  return {
    titulo: 'Principales inversiones',
    ayuda:
      principal && cinco !== null
        ? `El principal emisor pesa ${fmtP0(principal.pct)}; los cinco primeros, ${fmtP0(cinco)} (sumando las filas de un mismo emisor).`
        : 'Las que publica el documento.',
    conTipo: ficha.principales.some((p) => p.tipo),
    conSector: ficha.principales.some((p) => p.sector),
    filas: ficha.principales.map((p) => ({
      emisor: p.emisor,
      tipo: p.tipo,
      sector: p.sector,
      color: p.tipo ? COLOR_GRUPO_CLASE[grupoDe(p.tipo)] : 'var(--clase-otros)',
      ancho: Math.max(0, (p.pct / maximo) * 100),
      pct: pctFicha(p),
      negativo: p.pct < 0,
    })),
  };
}

// --- Desempeño (DesempenoFicha) ---

/** Una cifra de la tabla de desempeño: «—» si la ficha no la trae */
export const celdaFicha = (v: number | null) => (v === null ? '—' : fmtP2(v));

export interface TablaDesempeno {
  /** Con la volatilidad (solo la ficha técnica) */
  conVol: boolean;
  /** Con la columna del índice o la referencia */
  conRef: boolean;
  /** «Índice» o «Referencia» */
  ref: string;
  filas: {
    periodo: PeriodoFicha;
    etiqueta: string;
    rentabilidad: string;
    negativa: boolean;
    /** ▲ si le ganó al índice, ▼ si no; null sin los dos datos */
    gana: { simbolo: '▲' | '▼'; etiqueta: string } | null;
    referencia: string;
    volatilidad: string;
    volatilidadReferencia: string;
  }[];
}

/**
 * Rentabilidad y volatilidad del portafolio frente a su índice de referencia, como las publica la ficha. Del informe
 * mensual: solo la rentabilidad, con la referencia que trae (el promedio ponderado de las AFP) si la trae.
 */
export function tablaDesempeno(ficha: FichaTecnica): TablaDesempeno {
  const rent = new Map(ficha.rentabilidad.map((r) => [r.periodo, r]));
  const vol = new Map(ficha.volatilidad.map((r) => [r.periodo, r]));
  const informe = esInforme(ficha);
  return {
    conVol: ficha.volatilidad.length > 0,
    conRef: !informe || ficha.rentabilidad.some((r) => r.benchmark !== null),
    ref: informe ? 'Referencia' : 'Índice',
    filas: PERIODOS_FICHA.filter((p) => rent.has(p.id) || vol.has(p.id)).map((p) => {
      const r = rent.get(p.id);
      const v = vol.get(p.id);
      const gana =
        r?.portafolio != null && r.benchmark != null ? r.portafolio >= r.benchmark : null;
      return {
        periodo: p.id,
        etiqueta: p.etiqueta,
        rentabilidad: celdaFicha(r?.portafolio ?? null),
        negativa: r?.portafolio != null && r.portafolio < 0,
        gana:
          gana === null
            ? null
            : {
                simbolo: gana ? '▲' : '▼',
                etiqueta: `${gana ? 'Mejor' : 'Peor'} que ${informe ? 'la referencia' : 'el índice'}`,
              },
        referencia: celdaFicha(r?.benchmark ?? null),
        volatilidad: celdaFicha(v?.portafolio ?? null),
        volatilidadReferencia: celdaFicha(v?.benchmark ?? null),
      };
    }),
  };
}

/** Título y ayuda del desempeño; null si la ficha no trae rentabilidad ni volatilidad */
export function encabezadoDesempeno(ficha: FichaTecnica): { titulo: string; ayuda: string } | null {
  if (ficha.rentabilidad.length === 0 && ficha.volatilidad.length === 0) return null;
  const informe = esInforme(ficha);
  const referencia = ficha.indiceReferencia?.texto ?? null;
  return {
    titulo: !informe
      ? 'Desempeño frente a su índice de referencia'
      : referencia
        ? `Rentabilidad frente al ${referencia}`
        : 'Rentabilidad',
    ayuda: informe
      ? `Rentabilidad neta efectiva anual del portafolio según el informe mensual (no trae la volatilidad).${referencia ? ' ▲ ▼: mejor o peor que la referencia.' : ''}`
      : 'Rentabilidad efectiva anual y volatilidad del portafolio según la ficha técnica. ▲ ▼: mejor o peor que el índice.',
  };
}

/** La estrategia larga se corta en 260 caracteres, con «Ver más» */
export const LARGO_ESTRATEGIA = 260;

export const estrategiaCorta = (texto: string, abierta: boolean) =>
  abierta || texto.length <= LARGO_ESTRATEGIA
    ? texto
    : `${texto.slice(0, LARGO_ESTRATEGIA).trimEnd()}…`;

/** Un dato de la política o de los datos del portafolio; `valor` null se muestra como «—» */
export interface DatoFicha {
  etiqueta: string;
  valor: string | null;
}

/** La política de inversión: horizonte y plazo de permanencia (el objetivo y la estrategia van como texto) */
export const datosPolitica = (ficha: FichaTecnica): DatoFicha[] => {
  const informe = esInforme(ficha);
  return [
    {
      etiqueta: informe ? 'Tiempo mínimo recomendado' : 'Horizonte recomendado',
      valor: ficha.horizonte,
    },
    ...(informe ? [] : [{ etiqueta: 'Plazo de permanencia', valor: ficha.plazoPermanencia }]),
  ];
};

/** Datos del portafolio (y sus costos, en la ficha técnica) */
export function datosPortafolio(ficha: FichaTecnica): {
  titulo: string;
  ayuda: string | null;
  datos: DatoFicha[];
  /** El ejemplo de costos de la ficha, en una frase; null si no lo trae */
  ejemplo: string | null;
} {
  const valor =
    ficha.valorMillones === null ? null : fmtPesosCorto(ficha.valorMillones * 1_000_000);
  if (esInforme(ficha))
    return {
      titulo: 'Datos del portafolio',
      ayuda: 'El informe mensual no trae los costos, la calificación ni el número de partícipes.',
      datos: [{ etiqueta: 'Valor del portafolio', valor }],
      ejemplo: null,
    };
  const { costos } = ficha;
  return {
    titulo: 'Datos del portafolio y costos',
    ayuda: null,
    datos: [
      {
        etiqueta: 'Inicio de operaciones',
        valor: ficha.inicioOperaciones ? fmtFecha(ficha.inicioOperaciones) : null,
      },
      { etiqueta: 'Valor del portafolio', valor },
      {
        etiqueta: 'Número de partícipes',
        valor: ficha.participes === null ? null : ficha.participes.toLocaleString('es-CO'),
      },
      { etiqueta: 'Calificación del portafolio', valor: ficha.calificacion ?? 'No tiene' },
      {
        etiqueta: 'Comisión máxima',
        valor: costos.comisionPct === null ? null : fmtP2(costos.comisionPct),
      },
      {
        etiqueta: 'Remuneración efectivamente cobrada',
        valor: costos.remuneracionPct === null ? null : fmtP2(costos.remuneracionPct),
      },
      {
        etiqueta: 'Costos totales del último año',
        valor: costos.totalesPct === null ? null : fmtP2(costos.totalesPct),
      },
    ],
    ejemplo: costos.ejemplo
      ? `Con ${fmtPesos(costos.ejemplo.inicial)} durante un año: rendimientos brutos de ${fmtPesos(costos.ejemplo.rendimientos)}, gastos y comisiones de ${fmtPesos(costos.ejemplo.gastos)} y saldo final de ${fmtPesos(costos.ejemplo.final)}.`
      : null,
  };
}
