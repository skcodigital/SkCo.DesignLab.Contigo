import type { LineaGuion } from '../utils/sesion-grabada';

/**
 * Lo que «se dice» en la grabación ficticia de cada journey (el DesignLab no graba ni transcribe): una línea cada
 * SEGUNDOS_POR_PARTE de tiempo grabado, en reunión virtual con quién habla y en presencial como «Conversación». Las
 * marcas `resumen` son lo único que puede salir en el resumen con IA. Datos ficticios: sin nombres, documentos ni
 * contratos.
 */
export type JourneyGrabado = 'estrategia' | 'retiro';

export const GUIONES_SESION: Record<JourneyGrabado, readonly LineaGuion[]> = {
  estrategia: [
    {
      hablante: 'Asesor',
      texto:
        'Hoy revisamos cómo va su contrato de pensión voluntaria y si la estrategia sigue siendo la que usted quiere.',
      resumen: {
        en: 'hablado',
        texto:
          'Revisamos cómo va el contrato de pensión voluntaria y si la estrategia sigue siendo la que el cliente quiere.',
      },
    },
    {
      hablante: 'Cliente',
      texto:
        'Me preocupa que en los últimos meses subió y bajó bastante; no sé si estoy tomando más riesgo del que quiero.',
      resumen: {
        en: 'hablado',
        texto: 'Al cliente le preocupa cuánto se movió el saldo en los últimos meses.',
      },
    },
    {
      hablante: 'Asesor',
      texto:
        'Veamos en qué está invertido: hoy la mayor parte está en renta variable internacional y una parte menor en renta fija local.',
      resumen: {
        en: 'hablado',
        texto:
          'Vimos la composición de hoy: la mayor parte en renta variable internacional y una parte menor en renta fija local.',
      },
    },
    {
      hablante: 'Asesor',
      texto:
        'Le muestro una simulación con datos pasados de una distribución con más renta fija. Es para la conversación, no es una recomendación, y lo que pasó no asegura lo que va a pasar.',
      resumen: {
        en: 'hablado',
        texto:
          'Vimos una simulación con datos pasados de una distribución con más renta fija, con el aviso de que es para la conversación y no una recomendación.',
      },
    },
    {
      hablante: 'Cliente',
      texto:
        'Prefiero manejarlo yo: quiero pasar una parte a renta fija y dejar el resto como está.',
      resumen: {
        en: 'decidido',
        texto:
          'El cliente prefiere gestionar su estrategia: pasar una parte a renta fija y dejar el resto como está.',
      },
    },
    {
      hablante: 'Asesor',
      texto:
        'Como lo elige usted, es Autogestión: Skandia solo ejecuta. Si la distribución quedara por fuera de su perfil, haríamos una Recomendación Profesional en la que usted deja constancia.',
      resumen: {
        en: 'rp',
        texto:
          'Se explicó que en Autogestión Skandia solo ejecuta y que, si la distribución queda por fuera de su perfil, se hace una Recomendación Profesional en la que el cliente deja constancia.',
      },
    },
    {
      hablante: 'Cliente',
      texto: 'Entendido. ¿Me puede enviar un resumen por correo?',
      resumen: {
        en: 'proximo',
        texto: 'Enviar al cliente el resumen de la conversación por correo.',
      },
    },
    {
      hablante: 'Asesor',
      texto: 'Claro. Y agendamos un seguimiento en tres meses para ver cómo va.',
      resumen: { en: 'proximo', texto: 'Agendar una reunión de seguimiento en tres meses.' },
    },
    {
      hablante: 'Cliente',
      texto: 'Una cosa: en marzo voy a necesitar parte del dinero para un viaje.',
      resumen: {
        en: 'alerta',
        texto:
          'El cliente va a necesitar parte del dinero en marzo: revisar la liquidez antes de mover la estrategia.',
      },
    },
    {
      hablante: 'Asesor',
      texto: 'Lo tengo en cuenta para lo que dejemos en liquidez. Gracias por su tiempo.',
    },
  ],
  retiro: [
    {
      hablante: 'Asesor',
      texto: 'Hoy hablamos del retiro que quiere hacer de su pensión voluntaria.',
      resumen: {
        en: 'hablado',
        texto: 'Hablamos del retiro que el cliente quiere hacer de su pensión voluntaria.',
      },
    },
    {
      hablante: 'Cliente',
      texto: 'Necesito el dinero para la cuota inicial de un apartamento.',
      resumen: { en: 'hablado', texto: 'El retiro es para la cuota inicial de un apartamento.' },
    },
    {
      hablante: 'Asesor',
      texto:
        'Lo que se retiene al retirar es un anticipo: se descuenta del impuesto en la declaración de renta.',
      resumen: {
        en: 'hablado',
        texto:
          'Revisamos lo que se retiene al retirar: es un anticipo que se descuenta en la declaración de renta.',
      },
    },
    {
      hablante: 'Cliente',
      texto: '¿Y si saco solo una parte y el resto lo dejo invertido?',
      resumen: {
        en: 'hablado',
        texto: 'Vimos la opción de retirar solo una parte y dejar el resto invertido.',
      },
    },
    {
      hablante: 'Asesor',
      texto: 'Se puede. Veamos con el simulador cuánto saldría y cuánto seguiría invertido.',
    },
    {
      hablante: 'Cliente',
      texto: 'Prefiero retirar una parte ahora y dejar el resto.',
      resumen: {
        en: 'decidido',
        texto: 'El cliente prefiere retirar una parte ahora y dejar el resto invertido.',
      },
    },
    {
      hablante: 'Asesor',
      texto: 'Antes de radicar la solicitud, valídelo con su contador.',
      resumen: {
        en: 'proximo',
        texto: 'Validar el retiro con el contador antes de radicar la solicitud.',
      },
    },
    {
      hablante: 'Cliente',
      texto: 'Listo, le envío a mi contador el detalle de los aportes.',
      resumen: { en: 'proximo', texto: 'Enviar al contador el detalle de los aportes.' },
    },
    {
      hablante: 'Cliente',
      texto: 'Ah, y el próximo año quiero volver a aportar.',
      resumen: {
        en: 'alerta',
        texto:
          'El cliente quiere volver a aportar el próximo año: tenerlo en cuenta en el seguimiento.',
      },
    },
    {
      hablante: 'Asesor',
      texto: 'Perfecto. Le envío el resumen por correo.',
      resumen: {
        en: 'proximo',
        texto: 'Enviar al cliente el resumen de la conversación por correo.',
      },
    },
  ],
};
