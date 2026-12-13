import { Parte, ParteId } from './textos';

/** Naturaleza de lo que dice SAMI (ContentNature): un dato o una interpretación; en este journey nunca recomienda */
export type NaturalezaSami = 'dato' | 'interpretacion';

/** Lo que SAMI publica: un texto programado y, si hace falta, una lista */
export interface GuionSami {
  naturaleza: NaturalezaSami;
  texto: string;
  items?: readonly string[];
}

/** Una respuesta rápida: lo que el asesor pregunta con un toque y lo que SAMI responde */
export interface RespuestaRapidaSami {
  etiqueta: string;
  respuesta: GuionSami;
}

export interface GuionParte {
  /** Lo que SAMI publica la primera vez que se abre la parte */
  intro: readonly GuionSami[];
  respuestasRapidas: readonly RespuestaRapidaSami[];
}

/**
 * Los textos de SAMI de «Revisión de estrategia de inversión» (SamiTips de la versión 1 en el laboratorio de Lovable,
 * `estrategiaSamiTips.ts`). Son textos programados: no llevan cifras (las cifras están en cada parte, con su fuente y su
 * fecha) y ninguno es una recomendación. Todos son nuevos: requieren revisión de Cumplimiento.
 */
export const GUION_SAMI: Record<ParteId, GuionParte> = {
  cliente: {
    intro: [
      {
        naturaleza: 'dato',
        texto:
          'Empieza por lo que tiene en Skandia: marca los contratos sobre los que va la conversación. Si quieren, asocien la revisión a un objetivo y marca lo que confirmes con el cliente.',
      },
    ],
    respuestasRapidas: [
      {
        etiqueta: '¿De dónde sale el perfil?',
        respuesta: {
          naturaleza: 'dato',
          texto:
            'Del perfil registrado en cada contrato y de la última Recomendación Profesional que tú hiciste con este cliente. Contigo no informa una fecha de vigencia del perfilamiento: si tienes dudas, confírmalo con el cliente.',
        },
      },
    ],
  },
  portafolio: {
    intro: [
      {
        naturaleza: 'interpretacion',
        texto:
          'Aquí ves cómo están invertidos los contratos que marcaste: en qué clases de activo, en qué moneda, si están concentrados y cómo les ha ido. Lo que no tenga ficha guardada queda aparte: no se reparte ni se adivina.',
      },
    ],
    respuestasRapidas: [
      {
        etiqueta: '¿Qué tan profundo es el análisis?',
        respuesta: {
          naturaleza: 'dato',
          texto:
            'Llega hasta lo que publican las fichas técnicas y los informes mensuales: clases de activo, calificación, sector, principales emisores y, en los informes, la moneda. Lo que hay dentro de cada fondo (ETF, países, sectores) todavía no tiene una fuente confiable.',
        },
      },
    ],
  },
  alternativas: {
    intro: [
      {
        naturaleza: 'dato',
        texto:
          'Elige con el cliente el camino, como en el portal de clientes: la Estrategia Invested de Skandia, que se asigna con una Recomendación Profesional, o autogestión, de sólo ejecución. En cada uno ves la composición frente a hoy y cómo se habría comportado.',
      },
    ],
    respuestasRapidas: [
      {
        etiqueta: '¿Qué muestra la gráfica?',
        respuesta: {
          naturaleza: 'dato',
          texto:
            'Cómo se habría comportado cada distribución con los valores de unidad históricos de sus portafolios, con rebalanceo mensual. La rentabilidad pasada no garantiza rentabilidades futuras: no es una proyección ni una orden.',
        },
      },
      {
        etiqueta: '¿El portafolio está disponible en su plan?',
        respuesta: {
          naturaleza: 'dato',
          texto:
            'Todavía no tenemos la lista de portafolios elegibles por plan: confírmalo antes de llevarlo a la conversación.',
        },
      },
    ],
  },
  conversacion: {
    intro: [
      {
        naturaleza: 'interpretacion',
        texto:
          'Estas claves salen de los datos de las partes anteriores, cada una con su fuente y su fecha. Úsalas para preparar la conversación y para preguntar; no son un guion de venta ni una recomendación.',
      },
    ],
    respuestasRapidas: [],
  },
  decision: {
    intro: [
      {
        naturaleza: 'dato',
        texto:
          'Registra lo que decidió el cliente, incluso si decide mantener su estrategia. Si la decisión es cambiar la asignación, hazlo con el proceso de Recomendación Profesional de Contigo y vincúlalo aquí.',
      },
    ],
    respuestasRapidas: [],
  },
};

/** Lo que SAMI responde a lo que el asesor escribe (se turnan si hay varias) */
export const RESPUESTAS_TEXTO_LIBRE: readonly GuionSami[] = [
  {
    naturaleza: 'dato',
    texto:
      'En esta conversación solo uso los datos de las partes del journey, con su fuente y su fecha. Para un análisis más amplio, abre el navegador de contratos y portafolios.',
  },
];

/**
 * «Pregúntale a SAMI» (explicacionDeSeccion de Lovable): qué responde la parte y qué cubre. Nunca genera cifras. Las
 * partes de este journey no traen términos del glosario, así que va sin lista.
 */
export const explicacionDeParte = (p: Parte): GuionSami => ({
  naturaleza: 'dato',
  texto: `«${p.nombre}» responde ${p.pregunta} ${p.descripcion}`,
});

/** Etiqueta de cada naturaleza (SamiKindTag) */
export const ETIQUETA_NATURALEZA: Record<NaturalezaSami, string> = {
  dato: 'Dato',
  interpretacion: 'Interpretación',
};

/** Textos del panel, el riel y el acceso de SAMI en el journey */
export const TEXTOS_SAMI = {
  avatar: 'SAMI',
  titulo: 'SAMI · Copiloto de conversaciones',
  presentar: 'Presentar',
  verEtapa: 'Ver la etapa',
  tituloRecoger: 'Recoge a SAMI para presentarle la pantalla al cliente (Alt+S)',
  tituloRecogerCon: (etiqueta: string) => `${etiqueta} (Alt+S)`,
  escribiendo: 'SAMI está escribiendo',
  placeholder: 'Escríbele a SAMI…',
  enviar: 'Enviar',
  mostrar: 'Mostrar a SAMI',
  mostrarNuevos: (n: number) => `Mostrar a SAMI: ${n} mensajes nuevos`,
  tituloMostrar: 'Mostrar a SAMI (Alt+S)',
  acompana: 'SAMI te acompaña',
  atajo: 'Alt S',
  descartar: 'Descartar',
  verEnSami: (nuevos: number) => `Ver en SAMI${nuevos > 1 ? ` (${nuevos} nuevos)` : ''}`,
  preguntale: 'Pregúntale a SAMI',
} as const;
