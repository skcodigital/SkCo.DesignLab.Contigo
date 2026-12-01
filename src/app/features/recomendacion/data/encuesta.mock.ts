// Encuestas de perfil de riesgo del asistente.
// - Persona Natural: en producción las preguntas llegan de un servicio. Aquí son FICTICIAS (propias del laboratorio),
//   con la misma forma de esa respuesta y el mismo número de preguntas (8).
// - Persona Jurídica: el catálogo local con puntaje que tuvo producción (preguntas pj1…pj8, respuestas A…D).

/** Una opción de respuesta, con la forma que entrega el servicio de perfilamiento */
export interface RespuestaServicioRp {
  id: number;
  isOther: boolean;
  text: string;
}

/** Una pregunta, con la forma que entrega el servicio (el texto trae el número al inicio) */
export interface PreguntaServicioRp {
  id: number;
  text: string;
  type: number;
  answers: readonly RespuestaServicioRp[];
}

/** La encuesta, con la forma que entrega el servicio */
export interface EncuestaServicioRp {
  id: number;
  title: string;
  description: string;
  numQuestionsToShow: number;
  questions: readonly PreguntaServicioRp[];
}

const pregunta = (n: number, text: string, opciones: readonly string[]): PreguntaServicioRp => ({
  id: 9100 + n,
  text: `${n}. ${text}`,
  type: 1,
  answers: opciones.map((t, i) => ({ id: (9100 + n) * 10 + i + 1, isOther: false, text: t })),
});

/** Encuesta ficticia de Persona Natural (laboratorio) */
export const ENCUESTA_PN_RP: EncuestaServicioRp = {
  id: 91,
  title: 'Encuesta de perfil de inversión',
  description: '',
  numQuestionsToShow: 8,
  questions: [
    pregunta(1, '¿Cuál es tu principal propósito al invertir?', [
      'Conservar mi dinero sin sobresaltos.',
      'Hacerlo crecer de forma moderada.',
      'Buscar el mayor crecimiento posible.',
    ]),
    pregunta(2, '¿Cuándo crees que vas a necesitar este dinero?', [
      'En menos de un año.',
      'Entre uno y cinco años.',
      'En más de cinco años.',
    ]),
    pregunta(3, '¿Qué tanto conoces sobre inversiones?', [
      'Poco o nada.',
      'Conozco los productos más comunes.',
      'Invierto con frecuencia y conozco distintos mercados.',
    ]),
    pregunta(4, '¿En qué productos has invertido antes?', [
      'Cuentas de ahorro o CDT.',
      'Fondos de inversión.',
      'Acciones, divisas u otros productos de mayor riesgo.',
    ]),
    pregunta(5, 'Si tu inversión bajara un 10 % en un mes, ¿qué harías?', [
      'Retiraría todo el dinero.',
      'Esperaría a que se recupere.',
      'Invertiría más para aprovechar la baja.',
    ]),
    pregunta(6, '¿Qué parte de tus ahorros representa esta inversión?', [
      'Más de la mitad.',
      'Entre una cuarta parte y la mitad.',
      'Menos de una cuarta parte.',
    ]),
    pregunta(7, '¿Cómo ves tus ingresos en los próximos años?', [
      'Inciertos.',
      'Estables.',
      'Estables y en crecimiento.',
    ]),
    pregunta(8, '¿Qué frase te describe mejor?', [
      'Prefiero una ganancia baja pero segura.',
      'Acepto algunas variaciones para ganar un poco más.',
      'Acepto variaciones grandes buscando ganancias mayores.',
    ]),
  ],
};

const respuestasPn = (posiciones: readonly number[]): Record<string, string> =>
  Object.fromEntries(
    ENCUESTA_PN_RP.questions.map((q, i) => [String(q.id), String(q.answers[posiciones[i]].id)]),
  );

/**
 * Respuestas de ejemplo de la encuesta ficticia de Persona Natural que dan cada perfil con el cálculo del laboratorio
 * (para los datos de ejemplo de recomendaciones guardadas).
 */
export const RESPUESTAS_EJEMPLO_PN = {
  Prudente: respuestasPn([0, 0, 0, 0, 0, 0, 0, 0]),
  Observador: respuestasPn([0, 1, 1, 1, 1, 1, 1, 0]),
  Arriesgado: respuestasPn([2, 2, 2, 2, 2, 2, 2, 2]),
} as const;

/** Respuestas de ejemplo de Persona Jurídica (empresa con trayectoria) que dan cada perfil */
export const RESPUESTAS_EJEMPLO_PJ = {
  Prudente: { pj1: 'B', pj2: 'A', pj3: 'A', pj4: 'A', pj5: 'A', pj6: 'A', pj7: 'B', pj8: 'B' },
  Observador: { pj1: 'B', pj2: 'B', pj3: 'B', pj4: 'B', pj5: 'B', pj6: 'B', pj7: 'B', pj8: 'B' },
  Arriesgado: { pj1: 'B', pj2: 'C', pj3: 'C', pj4: 'D', pj5: 'C', pj6: 'C', pj7: 'B', pj8: 'B' },
} as const;

/** Pregunta del catálogo local de Persona Jurídica (con puntaje) */
export interface PreguntaPjRp {
  id: string;
  /** Si suma al puntaje del perfil */
  scored: boolean;
  text: string;
  options: readonly { code: string; label: string; points: number | null }[];
}

/** Catálogo local de Persona Jurídica (producción): la pregunta 1 define el tipo de empresa y no suma puntaje */
export const ENCUESTA_PJ_RP: readonly PreguntaPjRp[] = [
  {
    id: 'pj1',
    scored: false,
    text: '1. ¿Cómo definirías el ciclo en el que se encuentra hoy la empresa?',
    options: [
      {
        code: 'A',
        label:
          'Empresa joven, que está creciendo y su foco está 100% en el negocio y en la reinversión en el mismo.',
        points: null,
      },
      {
        code: 'B',
        label:
          'Empresa con trayectoria en la industria, que busca opciones para rentabilizar la liquidez y contemplar inversiones de mediano y largo plazo.',
        points: null,
      },
      {
        code: 'C',
        label:
          'Empresa madura, interesada en potencializar la liquidez, rentabilizar sus inversiones en el mercado e incluso conocer vehículos para optimizar beneficios tributarios.',
        points: null,
      },
    ],
  },
  {
    id: 'pj2',
    scored: true,
    text: '2. Al momento de hacer una inversión, disponer del dinero de forma inmediata es:',
    options: [
      { code: 'A', label: 'Muy relevante.', points: 1 },
      { code: 'B', label: 'Algo relevante.', points: 2 },
      { code: 'C', label: 'Nada relevante.', points: 3 },
    ],
  },
  {
    id: 'pj3',
    scored: true,
    text: '3. El periodo de tiempo que la empresa espera contar con la liquidez es:',
    options: [
      { code: 'A', label: 'Menos de 1 año.', points: 1 },
      { code: 'B', label: 'Entre 1 y 5 años.', points: 2 },
      { code: 'C', label: 'Más de 5 años.', points: 3 },
    ],
  },
  {
    id: 'pj4',
    scored: true,
    text: '4. Nivel de involucramiento de la empresa en el ámbito de las inversiones:',
    options: [
      {
        code: 'A',
        label: 'Experiencia con cuentas de ahorro, cuentas corrientes y/o CDTs.',
        points: 1,
      },
      {
        code: 'B',
        label: 'Además de los productos bancarios, experiencia con Fondos de Inversión Colectiva.',
        points: 2,
      },
      {
        code: 'C',
        label:
          'Adicional a lo tradicional, involucramiento en el mercado de bonos y/o portafolios de acciones.',
        points: 3,
      },
      {
        code: 'D',
        label:
          'Adicional a lo anterior, experiencia con productos sofisticados: notas estructuradas, derivados y/o fondos de capital privado.',
        points: 4,
      },
    ],
  },
  {
    id: 'pj5',
    scored: true,
    text: '5. ¿Cuál es el escenario que mejor se adecúa a las expectativas de la compañía al invertir?',
    options: [
      {
        code: 'A',
        label: 'Preferimos inversiones con comportamiento constante y pocas fluctuaciones.',
        points: 1,
      },
      {
        code: 'B',
        label:
          'Cómodos con algunos movimientos de valorización y desvalorización, buscando rentabilidades moderadas.',
        points: 2,
      },
      {
        code: 'C',
        label:
          'Cómodos con inversiones de altas variaciones, pero con potenciales ganancias de alto valor.',
        points: 3,
      },
    ],
  },
  {
    id: 'pj6',
    scored: true,
    text: '6. Ante una desvalorización de la inversión en el corto plazo, la decisión sería:',
    options: [
      { code: 'A', label: 'Retirar la totalidad del dinero.', points: 1 },
      { code: 'B', label: 'Retirar una parte, para invertir en opciones más seguras.', points: 2 },
      {
        code: 'C',
        label:
          'Esperar la recuperación, incluso hacer inversiones adicionales para aprovechar la baja de precios de los activos.',
        points: 3,
      },
    ],
  },
  {
    id: 'pj7',
    scored: false,
    text: '7. ¿En qué rango aproximado se encuentra la utilidad operacional?',
    options: [
      { code: 'A', label: 'Por debajo o igual a $625.000.000', points: null },
      { code: 'B', label: 'Mayor a $625.000.000 y menor a $2.500.000.000', points: null },
      { code: 'C', label: 'Mayor a $2.500.000.000', points: null },
    ],
  },
  {
    id: 'pj8',
    scored: false,
    text: '8. En términos de colaboradores directos, seleccione el rango que mejor se ajusta:',
    options: [
      { code: 'A', label: 'Menos de 10.', points: null },
      { code: 'B', label: 'Entre 11 y 50.', points: null },
      { code: 'C', label: 'Entre 51 y 200.', points: null },
      { code: 'D', label: 'Más de 200.', points: null },
    ],
  },
];
