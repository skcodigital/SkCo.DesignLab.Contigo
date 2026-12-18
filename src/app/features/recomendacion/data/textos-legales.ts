// Textos legales del asistente, con los valores de producción (aprobados por Cumplimiento).

export const LEGAL_RP = {
  respPerfil:
    'El cliente es responsable por la veracidad de la información suministrada y por las opciones que eligió en este documento, así como por el perfil de inversión que resulta de ellas. En consecuencia, Skandia AFP-ACCAI S.A. y Skandia Fiduciaria S.A. no asumen responsabilidad alguna derivada de dichas elecciones.',
  fiduResp:
    'Cada entidad asume de forma exclusiva e independiente la responsabilidad por el cumplimiento de las obligaciones derivadas de los productos que administra frente al consumidor financiero: Skandia AFP-ACCAI S.A. respecto de los portafolios del Fondo Voluntario de Pensión, y Skandia Fiduciaria S.A. respecto de los Fondos de Inversión Colectiva y Fondos de Capital Privado. Ninguna de ellas responde por las obligaciones a cargo de la otra.',
  biometria:
    'Autorización para el tratamiento de datos biométricos. La huella dactilar es un dato sensible y su registro es voluntario. Se recolecta con la única finalidad de verificar la identidad del firmante y prevenir el fraude y la suplantación en la vinculación. El titular no está obligado a autorizar su tratamiento y su negativa no impide la vinculación, caso en el cual la identidad se verifica por los demás medios previstos. El tratamiento se realiza conforme a la Ley 1581 de 2012 y a la Política de Tratamiento de Información disponible en www.skandia.com.co/proteccion-de-datos/, que el titular declara conocer al firmar este documento.',
  profReq1:
    '1. Portafolio de valores* +/= (78.939,06) UVT.\n2. Haber realizado (15) o más operaciones durante (60) días calendario** por valor de 552.573,41 UVT.\n3. Estar certificado como operador (AMV).',
  profReq2:
    '4. Ser un organismo financiero extranjero y multilateral.\n5. Ser una entidad vigilada por la Superfinanciera.\n6. Aquellos inversionistas clasificados como inversionista profesional, o su equivalente, en las jurisdicciones que hacen parte de la Alianza del Pacífico.',
  profDef:
    'Inversionista Profesional: Puedes marcar esta categoría si cuentas con la experiencia y conocimiento necesarios para comprender, evaluar y gestionar adecuadamente los riesgos sobre las decisiones de inversión, tienes un patrimonio de (157.878,12) UVT y alguna de las siguientes condiciones:',
  cliDef:
    'Cliente Inversionista: Si no cumples con los requisitos anteriores o deseas ser tratado como Cliente Inversionista, por favor marca esta opción.',
  modalidad:
    'Estás recibiendo una Asesoría No Independiente. Bajo esta modalidad nuestros asesores certificados te sugieren exclusivamente productos administrados por las entidades vigiladas por la Superintendencia Financiera de Colombia del conglomerado financiero de Skandia y no podrán asesorarte sobre productos de entidades diferentes.',
  comoSeAsigna: {
    title: 'Cómo se asigna esta mezcla',
    body: 'La mezcla sugerida combina tu perfil de inversión, el plazo y el objetivo de la inversión, aplicando las mismas reglas de segmentación del servicio Skandia Invested. El plazo es determinante: en horizontes cortos la mezcla prioriza preservar el capital sin importar el perfil, porque no hay tiempo suficiente para recuperarse de una caída del mercado; en horizontes largos incorpora mayor exposición a activos de crecimiento, porque el tiempo permite absorber las variaciones propias del mercado. Por esta razón, a mayor plazo la mezcla sugerida puede implicar una exposición al riesgo mayor a la que correspondería considerando únicamente tu perfil, e incluso coincidir con la mezcla asignada a un perfil de mayor tolerancia al riesgo en plazos más cortos. Tu perfil de inversión no cambia por ello. Estas reglas de asignación son las del servicio Skandia Invested y se encuentran descritas en su reglamento de uso y en los términos y condiciones que el cliente declara conocer y aceptar. La mezcla es una sugerencia: puedes apartarte de ella y elegir libremente una distribución distinta, lo cual quedará registrado en este documento.',
  },
  disclaimerSM:
    'La presente vinculación corresponde a productos simples masivos seleccionados por el cliente, sin recomendación profesional de Skandia.\n\nEl cliente declara conocer las características, condiciones y riesgos de los productos a los que se vincula, contenidas en el prospecto y demás documentación entregada.\n\nEl cliente conserva el derecho a solicitar en cualquier momento una recomendación profesional a través de un asesor certificado o de las herramientas tecnológicas disponibles.\n\nEl cliente acepta que las compañías del conglomerado de Skandia no pueden garantizar el capital ni la obtención de una rentabilidad.',
  disclaimer:
    '*Al no aceptar nuestra recomendación profesional podrás elegir diferentes productos y/o portafolios que podrían ser potencialmente más riesgosos que los recomendados o que no se adapten a tu perfil.\n\nAl aceptar la recomendación profesional, aceptas la vinculación a productos o portafolios de inversión compatibles con tu perfil de cliente, según el respectivo análisis de conveniencia expuesto y detallado por tu asesor comercial certificado.\n\nLa mezcla de portafolios de inversión presentada para el Fondo de Pensiones Voluntario corresponde con la recomendación vigente de nuestro equipo de inversiones, de acuerdo con tu perfil de cliente. Esta mezcla no se actualizará automáticamente, por lo cual deberás actualizar tus inversiones en compañía de un asesor certificado o una herramienta tecnológica.\n\nEl cliente acepta que las compañías del conglomerado de Skandia no pueden garantizar el capital ni la obtención de una rentabilidad.',
  intro:
    'El perfil de inversión es un análisis que evalúa el comportamiento de las personas hacia las distintas posibilidades de inversión. El conocimiento de este perfil permite al inversionista tomar las decisiones más acertadas según sus expectativas, necesidades y preferencias y monitorear su estrategia de inversión.\nEn la definición de este perfil influyen diversos factores, entre estos: dinámica con el dinero horizonte y destino de la inversión, rentabilidad esperada, conocimiento del mercado financiero y tolerancia al riesgo.',
  tab: 'Tabulación Perfil de Inversión (Menor o igual a 10 Prudente, 11-15 Observador y Mayor o igual a 16 Arriesgado)',
  tabPJ:
    'Tabulación Perfil de Inversión (Menor o igual a 5 Prudente, 6-10 Observador y Mayor o igual a 11 Arriesgado)',
  canalDigital:
    'Algunos productos de corto plazo permiten vinculación digital a través de www.skandia.com.co',
  solicitudSimple:
    'Para productos simples y simples masivos la recomendación profesional no es exigible (Decreto 1239 de 2024, Art. 2.40.2.1.4). Sin embargo, la entidad debe suministrarla cuando el cliente la solicite. Este campo deja constancia de que la recomendación fue ofrecida y de la decisión del cliente.',
} as const;

/** Análisis integral para productos complejos · Circular Externa 014 de 2025 */
export interface CampoAnalisisIntegral {
  key: 'portafolio' | 'situacion' | 'perdidas' | 'adecuacion';
  title: string;
  note: string;
  options: readonly string[];
}

export const CAMPOS_ANALISIS_INTEGRAL: readonly CampoAnalisisIntegral[] = [
  {
    key: 'portafolio',
    title: 'Peso de esta inversión dentro del patrimonio total del cliente',
    note: 'Considera las demás inversiones y activos que el cliente ha informado a la entidad.',
    options: [
      'Menos del 10% del patrimonio',
      'Entre el 10% y el 25%',
      'Entre el 25% y el 50%',
      'Más del 50% del patrimonio',
    ],
  },
  {
    key: 'situacion',
    title: 'Situación financiera del cliente frente a esta inversión',
    note: 'Según la información suministrada por el propio cliente. Corto plazo: menos de 2 años · Mediano plazo: de 2 a 5 años · Largo plazo: más de 5 años.',
    options: [
      'Invierte excedentes; no compromete su liquidez ni sus obligaciones',
      'Invierte recursos que podría necesitar entre 2 y 5 años',
      'Compromete recursos necesarios para obligaciones corrientes (menos de 2 años)',
    ],
  },
  {
    key: 'perdidas',
    title: 'Capacidad del cliente para asumir pérdidas en este producto',
    note: 'Capacidad real, no solo tolerancia declarada.',
    options: [
      'Puede asumir una pérdida total de lo invertido sin afectar su situación',
      'Puede asumir pérdidas parciales significativas',
      'Solo puede asumir pérdidas limitadas',
      'No puede asumir pérdidas',
    ],
  },
  {
    key: 'adecuacion',
    title:
      'La estructura riesgo-retorno del producto es adecuada a los intereses y necesidades del cliente en este momento',
    note: 'Valoración del asesor al momento de realizar la inversión.',
    options: ['Sí, es adecuada', 'No es adecuada'],
  },
];

/** UVT con la que se calculan los equivalentes en pesos de la categorización */
export const UVT_RP = { anio: 2026, valor: 52374, fuente: 'Resolución DIAN' } as const;
