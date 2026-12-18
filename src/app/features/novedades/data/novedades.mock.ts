// Centro de novedades «Lo nuevo en Contigo»: lo que llegó a Contigo cada semana. Textos de ejemplo del laboratorio.
import { RUTAS } from '@core/constants/rutas';
import { EdicionSemanal, Novedad } from '../interfaces/novedad';

export const EDICIONES: readonly EdicionSemanal[] = [
  { semana: 'actual', titulo: 'Esta semana', rango: '30 nov al 4 dic' },
  { semana: 'anterior', titulo: 'Semana anterior', rango: '23 al 27 nov' },
];

/** Edición vigente: «Edición semanal · 30 nov al 4 dic». */
export const EDICION_ACTUAL = EDICIONES[0];

export const NOVEDADES: readonly Novedad[] = [
  {
    id: 'mis-clientes',
    tipo: 'Nuevo',
    semana: 'actual',
    titulo: 'Toda tu cartera en Mis clientes',
    resumen: 'Mira a quién contactar primero y filtra tu cartera por oportunidad o segmento.',
    descripcion:
      'Ya no necesitas armar tu cartera en Excel: en Mis clientes ves a todos tus clientes con su saldo total (AUM), sus productos, si tienen MFund y en qué portafolios están.',
    donde: ['Menú lateral', 'Mis clientes'],
    pasos: [
      'Entra a Mis clientes desde el menú lateral.',
      'Toca una oportunidad (Retención, Cumpleaños, Cross-sell…) o un segmento para filtrar la tabla.',
      'Con «Columnas» eliges qué datos ver, como Tiene MFund o Portafolios, y en qué orden.',
    ],
    probar: { ruta: `/${RUTAS.misClientes}` },
  },
  {
    id: 'consolidacion-deuda',
    tipo: 'Nuevo',
    semana: 'actual',
    titulo: 'Simula la consolidación de deudas de tu cliente',
    resumen:
      'Compara sus deudas contra un crédito único en Skandia y muestra la diferencia en cuota.',
    descripcion:
      'Registra las deudas de tu cliente y compáralas con un crédito único en Skandia: ves al instante cuánto cambian los intereses y la cuota mensual.',
    donde: ['Comercial', 'Simuladores'],
    pasos: [
      'Abre el menú Comercial y entra a Simuladores.',
      'Elige «Consolidación de deuda» y registra cada deuda con su saldo, tasa E.A. y plazo.',
      'Revisa el resultado con tu cliente: intereses y cuota antes y después de consolidar.',
    ],
    probar: { ruta: `/${RUTAS.simuladorConsolidacion}` },
  },
  {
    id: 'recomendacion-ficha',
    tipo: 'Mejora',
    semana: 'actual',
    titulo: 'La recomendación profesional, en la ficha del cliente',
    resumen: 'Consulta la recomendación del cliente sin salir de su ficha.',
    descripcion:
      'La recomendación profesional del cliente ahora es una pestaña de su ficha: la revisas mientras preparas la reunión, sin buscarla en otra sección.',
    donde: ['Ficha del cliente', 'Recomendación Prof.'],
    pasos: [
      'Busca al cliente y abre su ficha.',
      'Entra a la pestaña «Recomendación Prof.».',
      'Revisa la recomendación vigente y su detalle antes de hablar con tu cliente.',
    ],
    probar: { ruta: `/${RUTAS.ficha}`, query: { tab: 'recomendacion' } },
  },
  {
    id: 'buscador-predictivo',
    tipo: 'Mejora',
    semana: 'actual',
    titulo: 'Encuentra clientes y casos mientras escribes',
    resumen: 'El buscador sugiere resultados en tiempo real y recuerda tus búsquedas.',
    descripcion:
      'El buscador del encabezado te sugiere clientes y casos desde la primera letra, con filtros y tus búsquedas recientes a la mano.',
    donde: ['Encabezado', 'Buscador'],
    pasos: [
      'Haz clic en el buscador del encabezado.',
      'Elige «Cliente» o «Caso» y empieza a escribir el nombre, la cédula o el número.',
      'Toca un resultado o una búsqueda reciente para ir directo.',
    ],
    probar: { ruta: `/${RUTAS.inicio}` },
  },
  {
    id: 'acompanamiento-retirar',
    tipo: 'Nuevo',
    semana: 'anterior',
    titulo: 'Misiones de acompañamiento al retirar',
    resumen: 'Planeación Pro te sugiere a qué clientes acompañar en su retiro.',
    descripcion:
      'Planeación Pro te propone cada semana las misiones de acompañamiento al retirar: a quién llamar, qué revisar y cómo dejar el acuerdo registrado.',
    donde: ['Inicio', 'Planeación Pro'],
    pasos: [
      'En Inicio, revisa tus misiones de la semana en Planeación Pro.',
      'Abre una misión para ver la guía de la conversación con el cliente.',
      'Registra el acuerdo al cerrar la misión; queda en la ficha del cliente.',
    ],
    probar: { ruta: `/${RUTAS.inicio}` },
  },
  {
    id: 'agendar-seguimiento',
    tipo: 'Mejora',
    semana: 'anterior',
    titulo: 'Agenda el seguimiento en tu calendario',
    resumen: 'Al cerrar una misión, agenda la llamada en Google Calendar, Teams o iOS.',
    descripcion:
      'Al cerrar una misión puedes agendar la llamada de seguimiento en Google Calendar, Teams o el Calendario de iOS, eligiendo primero la fecha y la hora.',
    donde: ['Planeación Pro', 'Cierre de la misión'],
    pasos: [
      'Cierra una misión de Planeación Pro con su acuerdo.',
      'Elige la fecha y la hora de la llamada de seguimiento.',
      'Escoge tu calendario: Google Calendar, Teams o Calendario de iOS.',
    ],
    probar: { ruta: `/${RUTAS.inicio}` },
  },
  {
    id: 'globo-novedad',
    tipo: 'Corrección',
    semana: 'anterior',
    titulo: 'El aviso «Ahora en Contigo» ya no tapa el botón de cerrar',
    resumen: 'El globo de novedad llega hasta la X y se cierra sin problema.',
    descripcion:
      'Corregimos el globo «Ahora en Contigo» de Planeación Pro: ya no tapa la X y en el celular la bienvenida queda centrada.',
    donde: ['Inicio', 'Planeación Pro'],
    pasos: [
      'Entra a Inicio y ubica Planeación Pro.',
      'Si ves el globo «Ahora en Contigo», léelo y ciérralo con la X.',
      'En el celular, la bienvenida aparece centrada en la pantalla.',
    ],
    probar: { ruta: `/${RUTAS.inicio}` },
  },
];

/** Lo que el asesor ya vio antes de entrar al laboratorio. */
export const VISTAS_INICIALES: readonly string[] = [
  'buscador-predictivo',
  'acompanamiento-retirar',
  'agendar-seguimiento',
];
