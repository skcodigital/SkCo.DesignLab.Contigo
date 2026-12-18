import { CategoriaProductos, CuentaRegistrada, RetencionesCpa, DetalleProducto, DetallesCpa, DetallesMf, IngresoCpa, Inmueble, Movimiento, MovimientoCpa, TipoProducto } from '../interfaces/productos';

export const CATEGORIAS_PRODUCTOS: readonly CategoriaProductos[] = [
  {
    id: 'ahorro',
    nombre: 'Ahorro Voluntario e inversión',
    icono: 'ahorro',
    abierta: true,
    productos: [
      {
        tipo: 'mf',
        edicion: '-ED',
        nombre: 'Potencializar mi inversión',
        contrato: '#100000063061',
        tag: 'Skandia Capital + Seguros',
        fondo: 'Fondo Voluntario de Pensión Skandia Multifund',
        saldoTotal: '$52.732.191',
      },
      {
        tipo: 'fic',
        nombre: 'Viaje',
        emoji: '✈️',
        contrato: '#301000052847',
        fondo: 'Fondo De Inversión Colectiva Skandia Efectivo',
        saldoTotal: '$8.415.300',
      },
      {
        tipo: 'cpa',
        nombre: 'Comprar para arrendar',
        contrato: '#140000027525',
        fondo: 'FIC Inmobiliario Cerrado Skandia',
        saldoTotal: '$52.732.191',
      },
    ],
  },
  { id: 'seguros', nombre: 'Seguros', icono: 'seguros', abierta: false, productos: [] },
];

/** Datos de cada producto de Óscar. El FIC se homologa con Multifund: mismas tarjetas y Composición y saldos. */
export const PRODUCTOS: Readonly<Record<TipoProducto, DetalleProducto>> = {
  mf: {
    tipo: 'mf',
    nombre: 'Potencializar mi inversión',
    contrato: '100000063061',
    fondo: 'Fondo Voluntario de Pensión Skandia Multifund',
    administradora: 'Skandia Pensiones y Cesantías S.A.',
    tag: 'Skandia Capital + Seguros',
    saldoTotal: '$52.732.191',
    saldoRetiro: '$147.650',
    capital: '$47.483.281',
    rendimientos: '$5.248.910',
    pctRendimientos: 10,
    beneficio: { saldoSinPerder: '$0', acumulado: '$0', devuelto: '$0', creditoPreaprobado: '$13.000.000' },
    etiquetaCuentas: 'Cuentas y débito',
  },
  fic: {
    tipo: 'fic',
    nombre: 'Viaje',
    emoji: '✈️',
    contrato: '301000052847',
    fondo: 'Fondo De Inversión Colectiva Skandia Efectivo',
    administradora: 'Skandia Fiduciaria S.A.',
    saldoTotal: '$8.415.300',
    saldoRetiro: '$8.415.300',
    capital: '$7.802.820',
    rendimientos: '$612.480',
    pctRendimientos: 7,
    etiquetaCuentas: 'Cuentas',
  },
  cpa: {
    tipo: 'cpa',
    nombre: 'Comprar para arrendar',
    contrato: '140000027525',
    fondo: 'FIC Inmobiliario Cerrado Skandia Comprar para Arrendar',
    administradora: 'Skandia Fiduciaria S.A.',
    saldoTotal: '$52.732.191',
    etiquetaSaldo: 'Capital + Valorización',
    capital: '$47.130.875',
    rendimientos: '$5.601.316',
    etiquetaRendimientos: 'Rendimientos + rentas pagadas',
    pctRendimientos: 11,
    rentas: { valor: '$3.000.000', cantidad: 11, destino: 'Bancolombia 8901' },
    etiquetaCuentas: 'Cuentas',
  },
};

/** Movimientos del FIC (sección Movimientos). */
export const MOVIMIENTOS_FIC: readonly Movimiento[] = [
  { tipo: 'Adición', fecha: '05/11/2026', bruto: '$ 500.000', neto: '$ 500.000' },
  { tipo: 'Retiro parcial', fecha: '21/10/2026', bruto: '$ -1.200.000', neto: '$ -1.195.200' },
  { tipo: 'Adición', fecha: '05/10/2026', bruto: '$ 500.000', neto: '$ 500.000' },
  { tipo: 'Ajuste', fecha: '30/09/2026', bruto: '$ 1.250', neto: '$ 1.250' },
  { tipo: 'Adición', fecha: '05/09/2026', bruto: '$ 500.000', neto: '$ 500.000' },
  { tipo: 'Retiro parcial', fecha: '18/08/2026', bruto: '$ -800.000', neto: '$ -796.800' },
  { tipo: 'Adición', fecha: '05/08/2026', bruto: '$ 500.000', neto: '$ 500.000' },
  { tipo: 'Adición', fecha: '05/07/2026', bruto: '$ 500.000', neto: '$ 500.000' },
  { tipo: 'Retiro parcial', fecha: '12/06/2026', bruto: '$ -350.000', neto: '$ -348.600' },
  { tipo: 'Adición', fecha: '05/06/2026', bruto: '$ 500.000', neto: '$ 500.000' },
];

/** Movimientos del FIC Inmobiliario Cerrado «Comprar para arrendar» (las rentas coinciden con «Tus ingresos»). */
export const MOVIMIENTOS_CPA: readonly MovimientoCpa[] = [
  { tipo: 'rentas', fecha: '28/10/2026', neto: '$248.526', bruto: '$248.526' },
  { tipo: 'egreso', fecha: '28/10/2026', neto: '$0,79', bruto: '$0,79' },
  { tipo: 'rentas', fecha: '28/07/2026', neto: '$265.310', bruto: '$265.310' },
  { tipo: 'egreso', fecha: '28/07/2026', neto: '$0,40', bruto: '$0,40' },
  { tipo: 'rentas', fecha: '28/04/2026', neto: '$271.890', bruto: '$271.890' },
  { tipo: 'compra', fecha: '15/03/2026', neto: '$5.000.000', bruto: '$5.000.000' },
  { tipo: 'rentas', fecha: '28/01/2026', neto: '$280.450', bruto: '$280.450' },
  { tipo: 'rentas', fecha: '28/10/2025', neto: '$262.118', bruto: '$262.118' },
  { tipo: 'rentas', fecha: '28/07/2025', neto: '$275.904', bruto: '$275.904' },
  { tipo: 'compra', fecha: '02/07/2025', neto: '$10.000.000', bruto: '$10.000.000' },
];

/** Inmuebles del FIC Inmobiliario Cerrado «Comprar para arrendar» (cifras ficticias del prototipo; fotos del blob de Skandia). */
export const FOTOS_INMUEBLES = 'https://skcoblobresources.blob.core.windows.net/digital-assets/images/inmuebles/';

export const INMUEBLES_CPA: readonly Inmueble[] = [
  { id: 'colpatria', nombre: 'T3 Centro Empresarial Colpatria', nombreCompleto: 'Torre 3 Centro Empresarial Colpatria', chip: 'Bogotá', ciudad: 'Bogotá', participacion: '33%', valorizacion: '10.05%', ocupacion: '100%', valorCompra: '$30.000.000', valorComercial: '$54.000.000', arrendatarios: 9, gla: '400m2', anioInversion: 2016, foto: 'T3_Centro_Empresarial_Colpatria' },
  { id: 'midtown', nombre: 'Edificio Midtown Plaza', nombreCompleto: 'Edificio Midtown Plaza', chip: 'Bogotá', ciudad: 'Bogotá', participacion: '12%', valorizacion: '8.40%', ocupacion: '96%', valorCompra: '$18.500.000', valorComercial: '$26.300.000', arrendatarios: 6, gla: '1.250m2', anioInversion: 2018, foto: 'Edificio_Midtown_Plaza' },
  { id: 'antejardin', nombre: 'Edificio Antejardín', nombreCompleto: 'Edificio Antejardín', chip: 'Medellín', ciudad: 'Medellín', participacion: '8%', valorizacion: '7.90%', ocupacion: '100%', valorCompra: '$12.000.000', valorComercial: '$16.800.000', arrendatarios: 4, gla: '2.100m2', anioInversion: 2017, foto: 'Edificio_Antejardin' },
  { id: 'bodegas', nombre: 'Bodegas Parque Logístico', nombreCompleto: 'Bodegas Parque Logístico', chip: 'B/quilla', ciudad: 'Barranquilla', participacion: '7%', valorizacion: '6.85%', ocupacion: '100%', valorCompra: '$10.400.000', valorComercial: '$13.900.000', arrendatarios: 2, gla: '8.600m2', anioInversion: 2019, foto: 'Bodegas_Parque_Logistico' },
  { id: 'mercedes', nombre: 'Parque Industrial Las Mercedes', nombreCompleto: 'Parque Industrial Las Mercedes', chip: 'C/marca', ciudad: 'Cundinamarca', participacion: '6%', valorizacion: '7.10%', ocupacion: '92%', valorCompra: '$9.200.000', valorComercial: '$12.100.000', arrendatarios: 3, gla: '6.400m2', anioInversion: 2015, foto: 'Parque_Industrial_Las_Mercedes' },
  { id: 'pacific', nombre: 'CC Pacific Mall', nombreCompleto: 'Centro Comercial Pacific Mall', chip: 'Cali', ciudad: 'Cali', participacion: '6%', valorizacion: '6.20%', ocupacion: '88%', valorCompra: '$9.000.000', valorComercial: '$11.400.000', arrendatarios: 41, gla: '3.900m2', anioInversion: 2014, foto: 'CC_Pacific_Mall' },
  { id: 'yacare', nombre: 'Edificio Yacaré', nombreCompleto: 'Edificio Yacaré', chip: 'Bogotá', ciudad: 'Bogotá', participacion: '5%', valorizacion: '8.10%', ocupacion: '100%', valorCompra: '$7.600.000', valorComercial: '$10.700.000', arrendatarios: 5, gla: '980m2', anioInversion: 2019, foto: 'Edificio_Yacare' },
  { id: 'santafe', nombre: 'CC Santa Fe', nombreCompleto: 'Centro Comercial Santa Fe', chip: 'Bogotá', ciudad: 'Bogotá', participacion: '5%', valorizacion: '7.40%', ocupacion: '97%', valorCompra: '$7.300.000', valorComercial: '$9.900.000', arrendatarios: 22, gla: '1.600m2', anioInversion: 2013, foto: 'CC_Santa_Fe' },
  { id: 'sequoya', nombre: 'Centro Empresarial Sequoya', nombreCompleto: 'Centro Empresarial Sequoya', chip: 'Bogotá', ciudad: 'Bogotá', participacion: '4%', valorizacion: '7.75%', ocupacion: '100%', valorCompra: '$6.100.000', valorComercial: '$8.300.000', arrendatarios: 3, gla: '720m2', anioInversion: 2020, foto: 'Centro_Empresarial_Sequoya' },
  { id: 'pepesierra', nombre: 'Local Comercial Pepe Sierra', nombreCompleto: 'Local Comercial Pepe Sierra', chip: 'Bogotá', ciudad: 'Bogotá', participacion: '4%', valorizacion: '6.95%', ocupacion: '100%', valorCompra: '$5.800.000', valorComercial: '$7.600.000', arrendatarios: 1, gla: '310m2', anioInversion: 2016, foto: 'Local_Comercial_Pepe_Sierra' },
  { id: 'falabella', nombre: 'P3 Ed. Torre Banco Falabella', nombreCompleto: 'Piso 3 Edificio Torre Banco Falabella', chip: 'Bogotá', ciudad: 'Bogotá', participacion: '3%', valorizacion: '7.20%', ocupacion: '100%', valorCompra: '$4.900.000', valorComercial: '$6.500.000', arrendatarios: 1, gla: '540m2', anioInversion: 2018, foto: 'P3_Ed_Torre_Banco_Falabella' },
  { id: 'punto97', nombre: 'P4 Edificio 97 Punto Empresarial', nombreCompleto: 'Piso 4 Edificio 97 Punto Empresarial', chip: 'Bogotá', ciudad: 'Bogotá', participacion: '2%', valorizacion: '7.60%', ocupacion: '100%', valorCompra: '$3.600.000', valorComercial: '$4.900.000', arrendatarios: 2, gla: '460m2', anioInversion: 2021, foto: 'P4_Edificio_97_Punto_Empresarial' },
  { id: 'quinta', nombre: 'Casa quinta', nombreCompleto: 'Casa quinta', chip: 'Cundinamarca', ciudad: 'Cundinamarca', participacion: '1%', valorizacion: '5.80%', ocupacion: '100%', valorCompra: '$2.100.000', valorComercial: '$2.700.000', arrendatarios: 1, gla: '350m2', anioInversion: 2022, foto: 'Casa_quinta' },
];

/** Pagos de rentas del CPA, del más reciente al más antiguo (11 trimestrales que suman las rentas pagadas: $3.000.000). */
export const INGRESOS_CPA: readonly IngresoCpa[] = [
  { n: 11, fecha: '28/Oct/2026', bruto: '$ 248.526,79', neto: '$ 248.526,79', destino: 'FIC Efectivo 2847' },
  { n: 10, fecha: '28/Jul/2026', bruto: '$ 265.310,40', neto: '$ 265.310,40', destino: 'Bancolombia 8901' },
  { n: 9, fecha: '28/Abr/2026', bruto: '$ 271.890,15', neto: '$ 271.890,15', destino: 'Bancolombia 8901' },
  { n: 8, fecha: '28/Ene/2026', bruto: '$ 280.450,75', neto: '$ 280.450,75', destino: 'Bancolombia 8901' },
  { n: 7, fecha: '28/Oct/2025', bruto: '$ 262.118,30', neto: '$ 262.118,30', destino: 'Bancolombia 8901' },
  { n: 6, fecha: '28/Jul/2025', bruto: '$ 275.904,62', neto: '$ 275.904,62', destino: 'Bancolombia 8901' },
  { n: 5, fecha: '28/Abr/2025', bruto: '$ 289.150,25', neto: '$ 289.150,25', destino: 'Bancolombia 8901' },
  { n: 4, fecha: '28/Ene/2025', bruto: '$ 270.336,48', neto: '$ 270.336,48', destino: 'Bancolombia 8901' },
  { n: 3, fecha: '28/Oct/2024', bruto: '$ 276.802,90', neto: '$ 276.802,90', destino: 'Bancolombia 8901' },
  { n: 2, fecha: '28/Jul/2024', bruto: '$ 279.614,36', neto: '$ 279.614,36', destino: 'Bancolombia 8901' },
  { n: 1, fecha: '28/Abr/2024', bruto: '$ 279.895,00', neto: '$ 279.895,00', destino: 'Bancolombia 8901' },
];

/** Pestaña Detalles del CPA (datos ficticios del Figma «FIC CPA DETALLES»). */
export const DETALLES_CPA: DetallesCpa = {
  // Ordenados de a pares por fila (dos columnas): contrato → producto → saldos → retenciones
  datos: [
    // Contrato
    { etiqueta: 'Número de contrato', valor: '140000027525' },
    { etiqueta: 'Fecha de apertura', valor: '2/Jun/2020' },
    { etiqueta: 'Compañía administradora', valor: 'Skandia Fiduciaria S.A.' },
    { etiqueta: 'Asesor', valor: 'Juan Alberto Rodríguez González' },
    // Producto
    { etiqueta: 'Clasificación del producto', valor: 'Complejo' },
    { etiqueta: 'Tipo de fondo', valor: 'Cerrado' },
    { etiqueta: 'Tipo de participación', valor: 'C' },
    { etiqueta: 'Comisión de administración', valor: '0.8%' },
    // Saldos y unidades
    { etiqueta: 'Saldo disponible', valor: '$52.000.000' },
    { etiqueta: 'Total de unidades', valor: '18.000' },
    // Retenciones y bloqueos
    { etiqueta: 'Retención total', valor: '$54.000' },
    { etiqueta: 'Provisión para retiro parcial', valor: '$0' },
    { etiqueta: 'Canje', valor: '$0' },
  ],
  ordenantes: [{ nombre: 'Carlos Eduardo Hernández López', identificacion: 'CC. 1111111', validoDesde: '5/May/2020' }],
  terceros: [{ nombre: 'Carlos Eduardo Hernández López', identificacion: 'CC. 1111111', validoDesde: '5/Jun/2020' }],
};

/**
 * Pestaña Detalles de Multifund «Skandia Capital + Seguros», como en Contigo. Datos ficticios, en pares por fila
 * (dos columnas); la suma asegurada coincide con la de Seguros en el resumen de saldos.
 */
export const DETALLES_MF: DetallesMf = {
  contrato: [
    { etiqueta: 'Mezcla Invest-ed', valor: '-' },
    { etiqueta: 'Ingreso Invest-ed', valor: '09/03/2020' },
    { etiqueta: 'Asesor', valor: 'Juan Alberto Rodríguez González' },
    { etiqueta: 'Total rendimientos retirados', valor: '$1.250.430' },
    { etiqueta: 'Programa', valor: 'Skandia Capital + Seguro' },
    { etiqueta: 'Total capital retirado', valor: '$3.800.000' },
    { etiqueta: 'Fecha de afiliación', valor: '26/02/2020' },
    { etiqueta: 'Primas brutas', valor: '$18.540.300' },
  ],
  coberturas: [
    { etiqueta: 'Suma asegurada por fallecimiento', valor: '$199.054.656' },
    { etiqueta: 'Suma asegurada por incapacidad total y permanente (ITP)', valor: null },
  ],
  // Beneficiarios de la póliza de vida (nombres ficticios); los porcentajes suman 100%
  beneficiarios: [
    { nombre: 'Valentina Ríos Mejía', parentesco: 'Cónyuge', porcentaje: '50%' },
    { nombre: 'Santiago Hernández Ríos', parentesco: 'Hijo', porcentaje: '25%' },
    { nombre: 'Marta Lucía Ramírez Gómez', parentesco: 'Madre', porcentaje: '25%' },
  ],
};

/** Cuentas registradas del CPA (la Bancolombia 8901 es el destino de las rentas). Datos ficticios. */
export const CUENTAS_CPA: readonly CuentaRegistrada[] = [
  {
    banco: 'Bancolombia',
    principal: true,
    origen: 'Personal',
    activa: true,
    usos: ['Aportes programados'],
    alias: 'Mi cuenta',
    numero: '#1000568901',
    tipo: 'Corriente',
  },
  {
    banco: 'Nubank',
    origen: 'Externa',
    activa: false,
    usos: [],
    alias: 'Inversiones',
    numero: '#32645858',
    tipo: 'Corriente',
    titular: 'Ricardo Pedraza Barrios',
  },
];

/**
 * Retenciones causadas del CPA (ficticias). Valor = tarifa × rendimientos; el total ($54.000) es la
 * «Retención total» de la pestaña Detalles. Exentos y NCRGO no causan retención.
 */
export const RETENCIONES_CPA: RetencionesCpa = {
  filas: [
    { tarifa: 'Exentos', rendimientos: '$1.800.000', valor: '$0' },
    { tarifa: '*NCRGO', rendimientos: '$420.000', valor: '$0' },
    { tarifa: '2.5%', rendimientos: '$480.000', valor: '$12.000' },
    { tarifa: '3.5%', rendimientos: '$400.000', valor: '$14.000' },
    { tarifa: '4%', rendimientos: '$250.000', valor: '$10.000' },
    { tarifa: '7%', rendimientos: '$257.143', valor: '$18.000' },
  ],
  totalRendimientos: '$3.607.143',
  totalValor: '$54.000',
};
