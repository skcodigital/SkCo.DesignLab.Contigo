// El correo con el resumen de la conversación para el cliente, como en el laboratorio de Lovable: sale del correo del
// propio asesor, firmado por él. Aquí solo se arma el texto (el DesignLab no envía correos): es lo que muestra y copia
// «Ver resumen para el cliente» en el Cierre de los dos journeys.
//
// Al cliente por su primer nombre y de usted o de tú, como elija el asesor (usted por defecto). Las secciones van en el
// orden en que llegan y solo si tienen algo. Con el resumen de la sesión grabada («Grabar sesión»), «Lo que hablamos» va
// primero y lo decidido, lo de la Recomendación Profesional y los próximos pasos se suman a su sección. Cierra con una
// línea corta y SIN firma (la pone el correo del asesor). Ningún número largo completo: los de 6 dígitos o más quedan
// con sus últimos 4.

/** Cómo trata el correo al cliente */
export type Tratamiento = 'usted' | 'tu';

/** Las dos opciones del selector, en su orden */
export const TRATAMIENTOS: readonly { id: Tratamiento; label: string }[] = [
  { id: 'usted', label: 'Usted' },
  { id: 'tu', label: 'Tú' },
];

/** La etiqueta del selector («En el correo, trata al cliente de: Usted · Tú») */
export const ETIQUETA_TRATAMIENTO = 'En el correo, trata al cliente de';

/** Textos del correo (los del laboratorio de Lovable) */
export const TEXTOS_CORREO = {
  asunto: (journey: string) => `Resumen de nuestra conversación: ${journey}`,
  saludo: (nombre: string) => (nombre ? `Hola, ${nombre}:` : 'Hola:'),
  intro: (journey: string) =>
    `Gracias por su tiempo hoy. Le comparto el resumen de nuestra conversación sobre «${journey}».`,
  hablado: 'Lo que hablamos',
  resumen: 'Resumen de la conversación',
  decidido: 'Lo que decidimos',
  recomendacion: 'Su Recomendación Profesional',
  proximos: 'Próximos pasos',
  avisos: 'Avisos importantes',
  cierre: 'Quedo a su disposición para cualquier pregunta.',
  ultimaRp: 'Su última Recomendación Profesional',
  rpVinculada: 'La decisión de hoy quedó respaldada con su Recomendación Profesional',
  rpPendiente: 'Para hacer este cambio, haremos con usted una Recomendación Profesional.',
  fueraDePerfil:
    'La estrategia elegida está por fuera de su perfil de riesgo. Para registrarla, haremos una Recomendación Profesional en la que usted deja constancia de que se aparta de la recomendación de Skandia para su perfil y asume ese riesgo.',
  reunion: 'Reunión de seguimiento',
} as const;

export type TextosCorreo = {
  readonly [K in keyof typeof TEXTOS_CORREO]: (typeof TEXTOS_CORREO)[K] extends string
    ? string
    : (texto: string) => string;
};

/** Los mismos textos de tú; los que no se dirigen al cliente no cambian */
export const TEXTOS_CORREO_TU: TextosCorreo = {
  ...TEXTOS_CORREO,
  intro: (journey: string) =>
    `Gracias por tu tiempo hoy. Te comparto el resumen de nuestra conversación sobre «${journey}».`,
  recomendacion: 'Tu Recomendación Profesional',
  cierre: 'Quedo a tu disposición para cualquier pregunta.',
  ultimaRp: 'Tu última Recomendación Profesional',
  rpVinculada: 'La decisión de hoy quedó respaldada con tu Recomendación Profesional',
  rpPendiente: 'Para hacer este cambio, haremos contigo una Recomendación Profesional.',
  fueraDePerfil:
    'La estrategia elegida está por fuera de tu perfil de riesgo. Para registrarla, haremos una Recomendación Profesional en la que dejas constancia de que te apartas de la recomendación de Skandia para tu perfil y asumes ese riesgo.',
};

/** Los textos del correo según el trato */
export const textosCorreo = (t: Tratamiento | null | undefined): TextosCorreo =>
  t === 'tu' ? TEXTOS_CORREO_TU : TEXTOS_CORREO;

/** Los números largos (6 dígitos o más: contratos, documentos) quedan con sus últimos 4 («•••7121») */
export const ocultarNumeros = (texto: string): string =>
  texto.replace(/\d{6,}/g, (n) => `•••${n.slice(-4)}`);

/** El primer nombre, con mayúscula inicial («ANDRÉS FELIPE» → «Andrés») */
export function primerNombre(nombre: string | null | undefined): string {
  const primero = (nombre ?? '').trim().split(/\s+/)[0] ?? '';
  if (!primero) return '';
  const minus = primero.toLocaleLowerCase('es-CO');
  return minus.charAt(0).toLocaleUpperCase('es-CO') + minus.slice(1);
}

/** Un punto de una sección, con sus subpuntos (los portafolios de la estrategia) */
export interface PuntoCorreo {
  texto: string;
  sub?: readonly string[];
}

/** Una sección del correo: su título y sus puntos */
export interface BloqueCorreo {
  titulo: string;
  puntos: readonly (string | PuntoCorreo)[];
}

/**
 * El resumen con IA de la sesión grabada («Grabar sesión»), si el asesor lo pidió. Sus alertas no van al correo: son
 * para el asesor, y los avisos al cliente son los ya validados
 */
export interface ResumenSesionCorreo {
  hablado: readonly string[];
  decidido: readonly string[];
  recomendacionProfesional: string | null;
  proximosPasos: readonly string[];
}

export interface EntradaCorreo {
  /** El nombre del cliente: el saludo usa solo el primero */
  nombreCliente: string;
  /** El nombre del journey */
  journey: string;
  bloques: readonly BloqueCorreo[];
  /** De usted (por defecto) o de tú: lo elige el asesor */
  tratamiento?: Tratamiento | null;
  /** El resumen de la sesión grabada, si se pidió */
  resumenSesion?: ResumenSesionCorreo | null;
}

const punto = (p: string | PuntoCorreo): PuntoCorreo => (typeof p === 'string' ? { texto: p } : p);
const limpio = (s: string) => ocultarNumeros(s.trim());

/**
 * Los bloques con el resumen de la sesión: «Lo que hablamos» primero y lo demás al final de su sección (que se crea si
 * no estaba), en el orden del correo: hablado, resumen, decidido, Recomendación Profesional, próximos pasos y avisos.
 * Sin resumen, los bloques quedan como llegan
 */
export function conResumenSesion(
  bloques: readonly BloqueCorreo[],
  s: ResumenSesionCorreo | null | undefined,
  x: TextosCorreo,
): readonly BloqueCorreo[] {
  if (!s) return bloques;
  const extra = new Map<string, readonly string[]>([
    [x.hablado, s.hablado],
    [x.decidido, s.decidido],
    [x.recomendacion, s.recomendacionProfesional ? [s.recomendacionProfesional] : []],
    [x.proximos, s.proximosPasos],
  ]);
  const orden = [x.hablado, x.resumen, x.decidido, x.recomendacion, x.proximos, x.avisos];
  // Un bloque con otro título va donde va el resumen de la conversación
  const lugar = (t: string) => (orden.includes(t) ? orden.indexOf(t) : orden.indexOf(x.resumen));
  const todos = [
    ...bloques,
    ...[...extra.keys()]
      .filter((t) => !bloques.some((b) => b.titulo === t))
      .map((titulo) => ({ titulo, puntos: [] })),
  ];
  return todos
    .map((b, i) => ({
      b: { titulo: b.titulo, puntos: [...b.puntos, ...(extra.get(b.titulo) ?? [])] },
      i,
    }))
    .sort((p, q) => lugar(p.b.titulo) - lugar(q.b.titulo) || p.i - q.i)
    .map((p) => p.b);
}

/** El texto del correo: saludo, introducción, una sección por bloque con sus puntos («- …») y el cierre */
export function textoCorreo(e: EntradaCorreo): string {
  const x = textosCorreo(e.tratamiento);
  const bloques = conResumenSesion(e.bloques, e.resumenSesion, x)
    .map((b) => ({
      titulo: b.titulo,
      puntos: b.puntos
        .map(punto)
        .map((p) => ({ texto: limpio(p.texto), sub: (p.sub ?? []).map(limpio).filter(Boolean) }))
        .filter((p) => p.texto),
    }))
    .filter((b) => b.puntos.length > 0);
  return [
    x.saludo(primerNombre(e.nombreCliente)),
    '',
    x.intro(e.journey.trim()),
    ...bloques.flatMap((b) => [
      '',
      b.titulo,
      ...b.puntos.flatMap((p) => [`- ${p.texto}`, ...p.sub.map((s) => `    - ${s}`)]),
    ]),
    '',
    x.cierre,
  ].join('\n');
}
