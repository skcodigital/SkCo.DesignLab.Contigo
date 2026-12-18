// Oferta de Fiduciaria para Persona Jurídica según el ciclo de la empresa y su perfil (valores de producción).

export type TextoOfertaPj =
  | 'joven'
  | 'tray_prudente'
  | 'tray_observador'
  | 'tray_arriesgado'
  | 'madura_observador'
  | 'madura_arriesgado';

export type TipoEmpresa = 'Empresa joven' | 'Empresa con trayectoria' | 'Empresa madura';

export interface OfertaPj {
  principal: readonly string[];
  complementaria: readonly string[];
  siempreDisponible: readonly string[];
  texto: TextoOfertaPj;
}

export const TEXTOS_OFERTA_PJ: Readonly<Record<TextoOfertaPj, string>> = {
  joven:
    'Entendiendo que las empresas buscan maximizar sus recursos disponibles de acuerdo con sus necesidades de caja, para el manejo de sus recursos líquidos le presentamos nuestro FIC Skandia Efectivo, fondo expuesto 100% a renta fija, que le permitirá preservar el capital, defenderse de volatilidades del mercado, contar con liquidez inmediata, múltiples opciones de recaudo y realizar pagos masivos en línea de forma rápida y sencilla.',
  tray_prudente:
    'Entendiendo que las empresas buscan maximizar sus recursos disponibles de acuerdo con sus necesidades de caja, presentamos nuestro FIC Skandia Multiplazo, con un perfil de riesgo moderado y pactos de permanencia a 90, 180 y 360 días, con ingreso diario y posibilidades de salida.\n\nPor otra parte, para el manejo de sus recursos líquidos le presentamos nuestro FIC Skandia Efectivo, fondo expuesto 100% a renta fija, que le permitirá preservar el capital, contar con liquidez inmediata, múltiples opciones de recaudo y realizar pagos masivos en línea.',
  tray_observador:
    'Presentamos el FIC Skandia Multiplazo, con perfil de riesgo moderado y pactos de permanencia a 90, 180 y 360 días, que permite el ingreso diario y da opciones de salida.\n\nPara el manejo de recursos líquidos, el FIC Skandia Efectivo (100% renta fija, liquidez inmediata, múltiples opciones de recaudo y pagos masivos en línea). Y si le interesa una oferta en activos alternativos, un vehículo que invierte en activos inmobiliarios arrendados a diferentes compañías, con capacidad de valorización y generación de rendimientos en el largo plazo.',
  tray_arriesgado:
    'Presentamos el FIC Skandia Multiplazo, con perfil de riesgo moderado y pactos de permanencia a 90, 180 y 360 días.\n\nPara el manejo de recursos líquidos, el FIC Skandia Efectivo. Si el perfil de riesgo permite invertir en activos alternativos: 1) el Fondo de Capital Privado Alternativo - Compartimiento Impacto, que busca generar impacto social mediante préstamos a Fintech en países latinoamericanos; 2) el Fondo Comprar para Arrendar (CPA), que invierte en activos inmobiliarios arrendados principalmente a multinacionales; 3) el Fondo Capital Privado Skandia Alternativo - Compartimiento Crédito Impulso, para clientes previamente autorizados.',
  madura_observador:
    'Presentamos el FIC Skandia Multiplazo, con perfil de riesgo moderado y pactos de permanencia a 90, 180 y 360 días.\n\nPara el manejo de recursos líquidos, el FIC Skandia Efectivo. Y si le interesa una oferta en activos alternativos, un vehículo que invierte en activos inmobiliarios arrendados a diferentes compañías, con capacidad de valorización y rendimientos en el largo plazo.',
  madura_arriesgado:
    'Presentamos el FIC Skandia Multiplazo, con perfil de riesgo moderado y pactos de permanencia a 90, 180 y 360 días.\n\nPara el manejo de recursos líquidos, el FIC Skandia Efectivo. Si el perfil permite activos alternativos: 1) el Fondo de Capital Privado Alternativo - Compartimiento Impacto (impacto social vía Fintech latinoamericanas); 2) un vehículo que invierte en activos inmobiliarios arrendados a diferentes compañías, con capacidad de valorización y rendimientos en el largo plazo; 3) el Fondo Capital Privado Skandia Alternativo - Compartimiento Crédito Impulso, para clientes previamente autorizados.',
};

const EFECTIVO_MONETARIO = ['FIC Skandia Efectivo', 'FIC Skandia Monetario'];
const COMPLEMENTARIA_OBSERVADOR = [
  'FIC Cerrado Inmobiliario Comprar para Arrendar',
  'FICI Skandia Urbano',
];
const COMPLEMENTARIA_ARRIESGADO = [
  'Fondo de Capital Privado Alternativo / Impacto',
  'FIC Cerrado Inmobiliario Comprar para Arrendar',
  'FICI Skandia Urbano',
  'Fondo Capital Privado Skandia Alternativo - Compartimiento Crédito Impulso',
];

/** Llave `«tipo de empresa»|«perfil»` */
export const OFERTAS_PJ: Readonly<Record<string, OfertaPj>> = {
  'Empresa joven|Prudente': {
    principal: EFECTIVO_MONETARIO,
    complementaria: [],
    siempreDisponible: [],
    texto: 'joven',
  },
  'Empresa joven|Observador': {
    principal: EFECTIVO_MONETARIO,
    complementaria: [],
    siempreDisponible: [],
    texto: 'joven',
  },
  'Empresa joven|Arriesgado': {
    principal: EFECTIVO_MONETARIO,
    complementaria: [],
    siempreDisponible: [],
    texto: 'joven',
  },
  'Empresa con trayectoria|Prudente': {
    principal: ['FIC Skandia Multiplazo'],
    complementaria: [],
    siempreDisponible: EFECTIVO_MONETARIO,
    texto: 'tray_prudente',
  },
  'Empresa con trayectoria|Observador': {
    principal: ['FIC Skandia Multiplazo'],
    complementaria: COMPLEMENTARIA_OBSERVADOR,
    siempreDisponible: EFECTIVO_MONETARIO,
    texto: 'tray_observador',
  },
  'Empresa con trayectoria|Arriesgado': {
    principal: ['FIC Skandia Multiplazo'],
    complementaria: COMPLEMENTARIA_ARRIESGADO,
    siempreDisponible: EFECTIVO_MONETARIO,
    texto: 'tray_arriesgado',
  },
  'Empresa madura|Prudente': {
    principal: ['FIC Skandia Multiplazo'],
    complementaria: [],
    siempreDisponible: EFECTIVO_MONETARIO,
    texto: 'tray_prudente',
  },
  'Empresa madura|Observador': {
    principal: ['FIC Skandia Multiplazo'],
    complementaria: COMPLEMENTARIA_OBSERVADOR,
    siempreDisponible: EFECTIVO_MONETARIO,
    texto: 'madura_observador',
  },
  'Empresa madura|Arriesgado': {
    principal: ['FIC Skandia Multiplazo'],
    complementaria: COMPLEMENTARIA_ARRIESGADO,
    siempreDisponible: EFECTIVO_MONETARIO,
    texto: 'madura_arriesgado',
  },
};
