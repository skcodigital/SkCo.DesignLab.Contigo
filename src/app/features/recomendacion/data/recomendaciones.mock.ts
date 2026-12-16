// Recomendaciones profesionales de ejemplo (todas ficticias). Las de Óscar (C.C. 111111111, el cliente de la ficha)
// salen en la pestaña «Recomendación Prof.»; las de futuros clientes, en la página del menú. Las hizo el asesor del
// laboratorio, Juan Alberto Rodríguez González.
//
// Los valores siguen el formato que guarda producción: perfil Prudente / Observador / Arriesgado, mezcla Invested
// en mayúsculas (CAUTA … AUDAZ), tipo de documento largo ('C.C.', 'NIT') y fechas en UTC sin zona
// (yyyy-mm-ddTHH:mm:ss), que el historial muestra en la hora local (Bogotá = UTC − 5).
import { RESPUESTAS_EJEMPLO_PJ, RESPUESTAS_EJEMPLO_PN } from './encuesta.mock';
import { type LineaProducto, requisitosDe } from '../utils/fondos';
import type {
  DistribucionRp,
  FilaFondoRp,
  IdentificacionRp,
  RecomendacionRp,
} from '../interfaces/recomendacion';

export const ASESOR_RP = {
  nombre: 'Juan Alberto Rodríguez González',
  documento: '80000001',
  correo: 'juan.rodriguez@ejemplo.com',
  calidad: 'Financial Planner',
  vinculo: 'Canal interno',
  certificacionAmv: 'Vigente',
} as const;

/** La operativa de la agencia (rol «Operativa» de la pestaña de la ficha; nombre ficticio) */
export const OPERATIVA_RP = {
  nombre: 'Laura Gómez',
  correo: 'laura.gomez@ejemplo.com',
  agencia: 'Agencia Bogotá Norte',
} as const;

/** Asesores de la agencia a los que la operativa puede asignar una recomendación (ficticios) */
export const ASESORES_AGENCIA_RP: readonly { nombre: string; documento: string; correo: string }[] = [
  { nombre: ASESOR_RP.nombre, documento: ASESOR_RP.documento, correo: ASESOR_RP.correo },
  { nombre: 'Camila Torres Restrepo', documento: '52000002', correo: 'camila.torres@ejemplo.com' },
  { nombre: 'Andrés Felipe Mejía Ruiz', documento: '79000003', correo: 'andres.mejia@ejemplo.com' },
];

/** Todos los requisitos documentales de los productos, marcados (`producto::requisito`) */
function requisitosMarcados(linea: LineaProducto, productos: readonly string[]): Record<string, boolean> {
  return Object.fromEntries(productos.flatMap((p) => requisitosDe(linea, p).map((r) => [`${p}::${r}`, true])));
}

/** El cliente de la ficha del laboratorio */
export const CLIENTE_FICHA_RP = {
  tipoDoc: 'C.C.',
  numeroDoc: '111111111',
  nombres: 'Óscar Camilo',
  apellidos: 'Hernández Ramírez',
  correo: 'oscar.hernandez@ejemplo.com',
  ciudad: 'Bogotá, Cundinamarca',
} as const;

interface ClienteMock {
  tipoDoc: string;
  numeroDoc: string;
  nombres: string;
  apellidos: string;
  correo: string;
  ciudad: string;
}

const identificacion = (c: ClienteMock, fecha: string): IdentificacionRp => ({
  advisorName: ASESOR_RP.nombre,
  advisorDocNumber: ASESOR_RP.documento,
  advisorQuality: ASESOR_RP.calidad,
  advisorLinkType: ASESOR_RP.vinculo,
  advisorAmvCertification: ASESOR_RP.certificacionAmv,
  advisoryCondition: 'No Independiente',
  clientDocType: c.tipoDoc,
  clientDocNumber: c.numeroDoc,
  clientFirstName: c.nombres,
  clientLastName: c.apellidos,
  city: c.ciudad,
  fillDate: fecha,
  fpEmail: ASESOR_RP.correo,
  clientEmail: c.correo,
});

/** Portafolios del FVP con su porcentaje: [id, nombre, %] */
const fvp = (...filas: [string, string, number][]): DistribucionRp['fvpSelection'] =>
  filas.map(([id, name, value]) => ({ id, name, value: String(value) }));

/** Fondos de Inversión Colectiva vinculados: [id, nombre] */
const fic = (...filas: [string, string][]): DistribucionRp['ficSelection'] =>
  filas.map(([id, name]) => ({ id, name, value: true }));

/** Producto fuera de catálogo («Otro») */
const otro = (fundName: string, percentage: string, classification = 'Simple'): FilaFondoRp => ({
  fundName,
  percentage,
  classification,
});

const distribucion = (d: Partial<DistribucionRp>): DistribucionRp => ({
  fvpSelection: [],
  ficSelection: [],
  otherProducts: [],
  linkageScope: 'fvp',
  otherFicProducts: [],
  specificNames: {},
  integralAnalysis: {},
  integralJustification: '',
  requirementChecks: {},
  ...d,
});

const OSCAR: ClienteMock = { ...CLIENTE_FICHA_RP };

const LAURA: ClienteMock = {
  tipoDoc: 'C.C.',
  numeroDoc: '222222222',
  nombres: 'Laura Marcela',
  apellidos: 'Torres Gil',
  correo: 'laura.torres@ejemplo.com',
  ciudad: 'Medellín, Antioquia',
};

/** Persona jurídica: la razón social va completa en el nombre (sin apellido) */
const COMERCIALIZADORA: ClienteMock = {
  tipoDoc: 'NIT',
  numeroDoc: '900000001',
  nombres: 'Comercializadora Andina S.A.S.',
  apellidos: '',
  correo: 'tesoreria@ejemplo.com',
  ciudad: 'Cali, Valle del Cauca',
};

const EL_ROBLE: ClienteMock = {
  tipoDoc: 'NIT',
  numeroDoc: '900000002',
  nombres: 'Inversiones El Roble S.A.S.',
  apellidos: '',
  correo: 'gerencia@ejemplo.com',
  ciudad: 'Bogotá, Cundinamarca',
};

const ANDRES: ClienteMock = {
  tipoDoc: 'C.C.',
  numeroDoc: '333333333',
  nombres: 'Andrés Felipe',
  apellidos: 'Gómez Rincón',
  correo: 'andres.gomez@ejemplo.com',
  ciudad: 'Barranquilla, Atlántico',
};

const MARIA: ClienteMock = {
  tipoDoc: 'C.C.',
  numeroDoc: '444444444',
  nombres: 'María José',
  apellidos: 'Pardo Vélez',
  correo: 'maria.pardo@ejemplo.com',
  ciudad: 'Cartagena de Indias, Bolívar',
};

const CAMILO: ClienteMock = {
  tipoDoc: 'C.C.',
  numeroDoc: '555555555',
  nombres: 'Camilo Andrés',
  apellidos: 'Ruiz Mejía',
  correo: 'camilo.ruiz@ejemplo.com',
  ciudad: 'Bucaramanga, Santander',
};

const base = {
  asesor: ASESOR_RP.nombre,
  tipoCliente: 'PN',
} as const;

export const RECOMENDACIONES_MOCK: readonly RecomendacionRp[] = [
  // ── Óscar (pestaña de la ficha) ──
  {
    // Finalizada y aceptada, con la mezcla Invested Paciente completa (más de 5 portafolios: «Ver más»)
    ...base,
    id: 'rp-0001',
    folio: 'RP-2026-000412',
    creada: '2026-09-09T15:12:00',
    modificada: '2026-09-09T15:48:00',
    estado: 'Finalizada',
    clienteSkandia: true,
    respuestas: {
      identification: identificacion(OSCAR, '2026-09-09'),
      survey: { surveyAnswers: { ...RESPUESTAS_EJEMPLO_PN.Observador }, riskProfile: 'Observador' },
      categorization: { category: 'Cliente inversionista', route: 'Normal' },
      selection: {
        objective: 'ahorro',
        term: 'medio',
        assignedMix: 'PACIENTE',
        pjOffer: null,
        clientDecision: 'accepted',
      },
      distribution: distribucion({
        fvpSelection: fvp(
          ['SKMMK', 'Skandia Strategist Conservador', 31.9],
          ['SKPRO2', 'Skandia PRO', 21.5],
          ['SKTEMP', 'Skandia Strategist Liquidez Colombia', 21.4],
          ['SKCOLX', 'Skandia Strategist Moderado', 6.9],
          ['SKMONY', 'Skandia Liquidez USA', 6],
          ['SKEXTP', 'Skandia Strategist Inversión Mundo Sostenible Mayor Riesgo', 5],
          ['OMACCG', 'Skandia Acciones Global', 2],
          ['SKACCE', 'Skandia Acciones Mercados Emergentes', 1.8],
          ['SKACP', 'Skandia Strategist Acciones Colombia', 1.5],
          ['SKAUSA', 'Skandia Acciones USA', 1],
          ['OMACTE', 'Skandia Acciones Nuevas Tecnologías', 1],
        ),
      }),
    },
  },
  {
    // Finalizada: el cliente rechazó la recomendación (FVP y FIC, con productos fuera de catálogo)
    ...base,
    id: 'rp-0002',
    folio: 'RP-2025-000188',
    creada: '2025-11-20T20:30:00',
    modificada: '2025-11-21T14:05:00',
    estado: 'Finalizada',
    clienteSkandia: true,
    respuestas: {
      identification: identificacion(OSCAR, '2025-11-20'),
      survey: { surveyAnswers: { ...RESPUESTAS_EJEMPLO_PN.Prudente }, riskProfile: 'Prudente' },
      categorization: { category: 'Cliente inversionista', route: 'Normal' },
      selection: {
        objective: 'puntual',
        term: 'medio',
        assignedMix: 'DISCRETA',
        pjOffer: null,
        clientDecision: 'rejected',
      },
      distribution: distribucion({
        fvpSelection: fvp(
          ['SKAUSA', 'Skandia Acciones USA', 40],
          ['OMACCG', 'Skandia Acciones Global', 30],
        ),
        otherProducts: [otro('Portafolio Balanceado Andino', '30')],
        ficSelection: fic(['2010U', 'FIC Skandia Efectivo']),
        otherFicProducts: [otro('FIC Renta Fija Regional', '')],
        linkageScope: 'both',
      }),
    },
  },
  {
    // Borrador a medias: solo identificación y encuesta
    ...base,
    id: 'rp-0003',
    folio: 'RP-2026-000530',
    creada: '2026-11-28T16:00:00',
    modificada: '2026-11-28T16:20:00',
    estado: 'Borrador',
    clienteSkandia: true,
    respuestas: {
      identification: identificacion(OSCAR, '2026-11-28'),
      survey: { surveyAnswers: { ...RESPUESTAS_EJEMPLO_PN.Observador }, riskProfile: 'Observador' },
      categorization: null,
      selection: null,
      distribution: null,
    },
  },

  {
    // Pendiente de aprobación: el cliente se apartó de la recomendación y la operación espera el visto bueno
    ...base,
    id: 'rp-0004',
    folio: 'RP-2026-000561',
    creada: '2026-12-03T10:05:00',
    modificada: '2026-12-03T10:41:00',
    estado: 'PendienteAprobacion',
    // La envía otra persona del equipo para que el asesor la apruebe (nombre ficticio)
    asesor: 'Laura Gómez',
    asignadoA: ASESOR_RP.nombre,
    clienteSkandia: true,
    respuestas: {
      identification: { ...identificacion(OSCAR, '2026-12-03'), operativeEmail: OPERATIVA_RP.correo },
      survey: { surveyAnswers: { ...RESPUESTAS_EJEMPLO_PN.Observador }, riskProfile: 'Observador' },
      categorization: { category: 'Cliente inversionista', route: 'Normal' },
      selection: {
        objective: 'ahorro',
        term: 'largo',
        assignedMix: 'PACIENTE',
        pjOffer: null,
        clientDecision: 'rejected',
      },
      // Completa, como la deja la operativa al enviarla: análisis integral y requisitos documentales incluidos
      distribution: {
        ...distribucion({
          fvpSelection: fvp(
            ['SKAUSA', 'Skandia Acciones USA', 50],
            ['OMACTE', 'Skandia Acciones Nuevas Tecnologías', 30],
            ['SKMMK', 'Skandia Strategist Conservador', 20],
          ),
        }),
        integralAnalysis: {
          portafolio: 'Entre el 10% y el 25%',
          situacion: 'Invierte excedentes; no compromete su liquidez ni sus obligaciones',
          perdidas: 'Puede asumir pérdidas parciales significativas',
          adecuacion: 'Sí, es adecuada',
        },
        requirementChecks: requisitosMarcados('FVP', [
          'Skandia Acciones USA',
          'Skandia Acciones Nuevas Tecnologías',
          'Skandia Strategist Conservador',
        ]),
      },
    },
  },

  // ── Futuros clientes (página del menú) ──
  {
    // Ruta FastTrack: no pasa por la decisión del cliente (solo productos simples masivos)
    ...base,
    id: 'rp-0101',
    folio: 'RP-2026-000477',
    creada: '2026-10-14T14:40:00',
    modificada: '2026-10-14T15:15:00',
    estado: 'Finalizada',
    clienteSkandia: false,
    respuestas: {
      identification: identificacion(LAURA, '2026-10-14'),
      survey: { surveyAnswers: { ...RESPUESTAS_EJEMPLO_PN.Arriesgado }, riskProfile: 'Arriesgado' },
      categorization: { category: 'Cliente inversionista', route: 'FastTrack' },
      selection: null,
      distribution: distribucion({
        fvpSelection: fvp(
          ['SKPRO2', 'Skandia PRO', 60],
          ['SKTEMP', 'Skandia Strategist Liquidez Colombia', 40],
        ),
        ficSelection: fic(['2010U', 'FIC Skandia Efectivo'], ['FOMONE', 'FIC Skandia Monetario']),
        linkageScope: 'both',
      }),
    },
  },
  {
    // Persona jurídica en borrador (solo identificación)
    ...base,
    tipoCliente: 'PJ',
    id: 'rp-0102',
    folio: 'RP-2026-000521',
    creada: '2026-11-25T21:05:00',
    modificada: '2026-11-25T21:40:00',
    estado: 'Borrador',
    clienteSkandia: false,
    respuestas: {
      identification: identificacion(COMERCIALIZADORA, '2026-11-25'),
      survey: null,
      categorization: null,
      selection: null,
      distribution: null,
    },
  },
  {
    // Persona jurídica finalizada: FVP con productos fuera de catálogo y más de 5 FIC («Ver más» en las dos)
    ...base,
    tipoCliente: 'PJ',
    id: 'rp-0103',
    folio: 'RP-2026-000498',
    creada: '2026-11-04T19:00:00',
    modificada: '2026-11-04T19:35:00',
    estado: 'Finalizada',
    clienteSkandia: false,
    respuestas: {
      identification: identificacion(EL_ROBLE, '2026-11-04'),
      survey: { surveyAnswers: { ...RESPUESTAS_EJEMPLO_PJ.Observador }, riskProfile: 'Observador' },
      categorization: { category: 'Inversionista profesional', route: 'Normal' },
      selection: {
        objective: 'ahorro',
        term: 'largo',
        assignedMix: 'DINÁMICA',
        pjOffer: 'tray_observador',
        clientDecision: 'accepted',
      },
      distribution: distribucion({
        fvpSelection: fvp(
          ['SKPRO2', 'Skandia PRO', 30],
          ['SKMMK', 'Skandia Strategist Conservador', 25],
          ['SKTEMP', 'Skandia Strategist Liquidez Colombia', 15],
          ['SKEXTP', 'Skandia Strategist Inversión Mundo Sostenible Mayor Riesgo', 10],
        ),
        otherProducts: [
          otro('Portafolio Corporativo Plus', '12', 'Complejo'),
          otro('Portafolio Tesorería Andina', '8'),
        ],
        ficSelection: fic(
          ['2010U', 'FIC Skandia Efectivo'],
          ['FOMONE', 'FIC Skandia Monetario'],
          ['FORFLO', 'FIC Skandia Multiplazo'],
          ['FOINMA', 'FIC Cerrado Inmobiliario Comprar para Arrendar'],
          ['FICI Skandia Urbano', 'FICI Skandia Urbano'],
        ),
        otherFicProducts: [otro('FIC Liquidez Empresarial', '', 'Simple masivo')],
        linkageScope: 'both',
      }),
    },
  },
  {
    // Finalizada, el cliente rechazó: la mitad en un producto fuera de catálogo
    ...base,
    id: 'rp-0104',
    folio: 'RP-2026-000455',
    creada: '2026-09-22T13:10:00',
    modificada: '2026-09-23T16:45:00',
    estado: 'Finalizada',
    clienteSkandia: false,
    respuestas: {
      identification: identificacion(ANDRES, '2026-09-22'),
      survey: { surveyAnswers: { ...RESPUESTAS_EJEMPLO_PN.Prudente }, riskProfile: 'Prudente' },
      categorization: { category: 'Cliente inversionista', route: 'Normal' },
      selection: {
        objective: 'puntual',
        term: 'corto',
        assignedMix: 'CAUTA',
        pjOffer: null,
        clientDecision: 'rejected',
      },
      distribution: distribucion({
        fvpSelection: fvp(['SKESVI', 'Skandia Especial Vista', 50]),
        otherProducts: [otro('Portafolio Liquidez Andina', '50')],
      }),
    },
  },
  {
    // De hace más de un año (sale del filtro «Último año»)
    ...base,
    id: 'rp-0105',
    folio: 'RP-2025-000097',
    creada: '2025-08-12T17:20:00',
    modificada: '2025-08-12T18:02:00',
    estado: 'Finalizada',
    clienteSkandia: false,
    respuestas: {
      identification: identificacion(MARIA, '2025-08-12'),
      survey: { surveyAnswers: { ...RESPUESTAS_EJEMPLO_PN.Observador }, riskProfile: 'Observador' },
      categorization: { category: 'Cliente inversionista', route: 'Normal' },
      selection: {
        objective: 'ahorro',
        term: 'muylargo',
        assignedMix: 'DECIDIDA',
        pjOffer: null,
        clientDecision: 'accepted',
      },
      distribution: distribucion({
        fvpSelection: fvp(
          ['SKPRO2', 'Skandia PRO', 40],
          ['SKEXTP', 'Skandia Strategist Inversión Mundo Sostenible Mayor Riesgo', 35],
          ['SKCOLX', 'Skandia Strategist Moderado', 25],
        ),
      }),
    },
  },
  {
    // Borrador de este año, pero de hace más de 3 meses
    ...base,
    id: 'rp-0106',
    folio: 'RP-2026-000231',
    creada: '2026-03-16T15:00:00',
    modificada: '2026-03-16T15:25:00',
    estado: 'Borrador',
    clienteSkandia: false,
    respuestas: {
      identification: identificacion(CAMILO, '2026-03-16'),
      survey: { surveyAnswers: { ...RESPUESTAS_EJEMPLO_PN.Arriesgado }, riskProfile: 'Arriesgado' },
      categorization: { category: 'Cliente inversionista', route: 'Normal' },
      selection: null,
      distribution: null,
    },
  },
];
