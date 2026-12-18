// «Mis clientes» (menú lateral): datos de ejemplo del diseño «Mis clientes en Contigo». Todos ficticios.

/** Segmentos de servicio, como en Radiografía de empresa. */
export type Segmento = 'Finanzas Personales' | 'Privilegio' | 'Elite' | 'Wealth';
export type IdOportunidad = 'ret' | 'cum' | 'camp' | 'pen' | 'cross';
export type Tono = 'warning' | 'brand' | 'info' | 'violeta' | 'teal';

/** Portafolios de los contratos MFund. */
export type Portafolio = 'Strategist' | 'Especial';

/** Contrato de un producto del cliente. */
export interface ProductoCliente {
  readonly nombre: string;
  readonly contrato: string;
  /** Programa del contrato (p. ej. «Capital + Seguro»). */
  readonly programa: string;
  /** Portafolio del contrato MFund (Multifund): Strategist o Especial. Los demás productos no tienen. */
  readonly portafolio?: Portafolio;
  readonly saldo: number;
  /** Fecha de inicio AAAA-MM-DD. */
  readonly inicio: string;
}

/** Grupo del cliente frente a la reforma pensional. */
export type GrupoReforma = 'Transición' | 'Sistema de pilares';

export type PerfilRiesgo = 'Conservador' | 'Moderado' | 'Agresivo';

export interface ClienteCartera {
  readonly nombre: string;
  /** Número de cédula (ficticio), solo dígitos. */
  readonly cc: string;
  readonly segmento: Segmento;
  /** Fecha de nacimiento AAAA-MM-DD (la edad y los días para el cumpleaños se calculan). */
  readonly nacimiento: string;
  readonly genero: 'Femenino' | 'Masculino';
  readonly profesion: string;
  /** Celular (ficticio), solo dígitos. */
  readonly celular: string;
  readonly correo: string;
  readonly ciudad: string;
  readonly pais: string;
  readonly perfilRiesgo: PerfilRiesgo;
  /** Persona expuesta políticamente. */
  readonly pep: boolean;
  readonly beneficioTributario: boolean;
  readonly investEd: boolean;
  /** Semanas cotizadas a pensión obligatoria. */
  readonly semanasCotizadas: number;
  readonly grupoReforma: GrupoReforma;
  readonly saldo: number;
  /** Solicitudes de retiro en curso (0 = ninguna). */
  readonly retirosEnCurso: number;
  /** TIR consolidada de sus contratos MFund, en % anual (p. ej. 9.84). Solo si tiene MFund. */
  readonly tirMfund?: number;
  /** Contratos vigentes; su saldo suma el saldo total del cliente. */
  readonly productos: readonly ProductoCliente[];
  readonly ultima: string;
  readonly proximo: string;
  /** Seguimiento vencido. */
  readonly vencido?: boolean;
  readonly etiqueta: string;
  readonly oportunidades: readonly IdOportunidad[];
}

export interface Oportunidad {
  readonly id: IdOportunidad;
  readonly tipo: string;
  readonly titulo: string;
  readonly clientes: number;
  readonly tono: Tono;
  /** La señal en una frase, después del número de clientes: «49 clientes pidieron retiro…». */
  readonly senal: string;
  /** Dato extra opcional debajo de la señal. */
  readonly nota?: string;
  /** Pide atención primero: se destaca y va de primera. */
  readonly urgente?: boolean;
}

export const SEGMENTOS: readonly ('Todos' | Segmento)[] = ['Todos', 'Finanzas Personales', 'Privilegio', 'Elite', 'Wealth'];

export const OPORTUNIDADES: readonly Oportunidad[] = [
  { id: 'ret', tipo: 'Retención', titulo: 'Pidieron retiro, traslado o tienen una queja', clientes: 49, tono: 'warning', senal: 'pidieron retiro, traslado o tienen una queja', nota: 'Contáctalos primero', urgente: true },
  { id: 'cum', tipo: 'Cumpleaños', titulo: 'Cumplen años este mes', clientes: 596, tono: 'brand', senal: 'cumplen años este mes', nota: '23 esta semana' },
  { id: 'camp', tipo: 'Campaña', titulo: 'Campaña tributaria 2026', clientes: 514, tono: 'info', senal: 'aplican a la campaña tributaria 2026' },
  { id: 'pen', tipo: 'Pensión obligatoria', titulo: 'Cerca de la edad de pensión', clientes: 128, tono: 'violeta', senal: 'están cerca de la edad de pensión' },
  { id: 'cross', tipo: 'Cross-sell', titulo: 'Con un solo producto', clientes: 25124, tono: 'teal', senal: 'tienen un solo producto' },
];

export const TOTAL_CLIENTES = 43318;

export const CLIENTES: readonly ClienteCartera[] = [
  { nombre: 'Laura Restrepo Gómez', cc: '52413185', segmento: 'Elite', nacimiento: '1978-03-14', genero: 'Femenino', profesion: 'Médica', correo: 'laura.restrepo@example.com', celular: '3001234518', ciudad: 'Medellín', pais: 'Colombia', perfilRiesgo: 'Agresivo', pep: false, beneficioTributario: true, investEd: true, semanasCotizadas: 1150, grupoReforma: 'Transición', saldo: 1840250000, retirosEnCurso: 1, tirMfund: 9.84, productos: [{ nombre: 'Multifund', contrato: '10482231', programa: 'Capital + Seguro', portafolio: 'Strategist', saldo: 920000000, inicio: '2015-03-10' }, { nombre: 'Pensión obligatoria', contrato: '20311874', programa: 'Retiro', saldo: 512400000, inicio: '2004-08-02' }, { nombre: 'Cesantías', contrato: '30157726', programa: 'Ahorro', saldo: 87850000, inicio: '2010-02-15' }, { nombre: 'Skandia Vida Unit Linked', contrato: '40928115', programa: 'Capital + Seguro', saldo: 320000000, inicio: '2019-11-21' }], ultima: 'hace 3 días', proximo: 'Hoy', etiqueta: 'Prioridad venta', oportunidades: ['ret'] },
  { nombre: 'Andrés Felipe Rojas', cc: '80258411', segmento: 'Finanzas Personales', nacimiento: '1984-12-05', genero: 'Masculino', profesion: 'Ingeniero civil', correo: 'andres.rojas@example.com', celular: '3157820411', ciudad: 'Bogotá', pais: 'Colombia', perfilRiesgo: 'Moderado', pep: false, beneficioTributario: true, investEd: false, semanasCotizadas: 820, grupoReforma: 'Sistema de pilares', saldo: 312700000, retirosEnCurso: 0, tirMfund: 7.12, productos: [{ nombre: 'Multifund', contrato: '10577409', programa: 'Tributario', portafolio: 'Especial', saldo: 198300000, inicio: '2018-06-05' }, { nombre: 'Pensión obligatoria', contrato: '20488152', programa: 'Retiro', saldo: 114400000, inicio: '2008-01-14' }], ultima: 'hace 2 semanas', proximo: 'Vencido · 28 nov', vencido: true, etiqueta: 'Campaña tributaria', oportunidades: ['cum', 'camp'] },
  { nombre: 'Carolina Mejía Torres', cc: '1020743741', segmento: 'Finanzas Personales', nacimiento: '2003-07-22', genero: 'Femenino', profesion: 'Diseñadora gráfica', correo: 'carolina.mejia@example.com', celular: '3204417741', ciudad: 'Cali', pais: 'Colombia', perfilRiesgo: 'Moderado', pep: false, beneficioTributario: false, investEd: true, semanasCotizadas: 160, grupoReforma: 'Sistema de pilares', saldo: 18500000, retirosEnCurso: 0, tirMfund: 3.05, productos: [{ nombre: 'Multifund', contrato: '10903317', programa: 'Capital', portafolio: 'Strategist', saldo: 18500000, inicio: '2025-09-01' }], ultima: 'hace 1 mes', proximo: '9 dic', etiqueta: 'Nuevo cliente', oportunidades: ['cross'] },
  { nombre: 'Jorge Iván Duque', cc: '19374064', segmento: 'Wealth', nacimiento: '1966-01-19', genero: 'Masculino', profesion: 'Empresario', correo: 'jorge.duque@example.com', celular: '3112906064', ciudad: 'Miami', pais: 'Estados Unidos', perfilRiesgo: 'Conservador', pep: true, beneficioTributario: true, investEd: false, semanasCotizadas: 1250, grupoReforma: 'Transición', saldo: 2970400000, retirosEnCurso: 3, tirMfund: 11.37, productos: [{ nombre: 'Multifund', contrato: '10204486', programa: 'Capital + Seguro', portafolio: 'Especial', saldo: 1450000000, inicio: '2009-04-20' }, { nombre: 'Pensión obligatoria', contrato: '20090713', programa: 'Retiro', saldo: 780200000, inicio: '1994-05-02' }, { nombre: 'Fondo de inversión colectiva', contrato: '50366240', programa: 'Capital', saldo: 410000000, inicio: '2016-10-11' }, { nombre: 'Skandia Vida Unit Linked', contrato: '40455019', programa: 'Capital + Seguro', saldo: 250000000, inicio: '2012-07-30' }, { nombre: 'Multifund', contrato: '10822654', programa: 'Educación', portafolio: 'Strategist', saldo: 80200000, inicio: '2021-02-01' }], ultima: 'ayer', proximo: '12 dic', etiqueta: 'Pensión', oportunidades: ['pen'] },
  { nombre: 'Natalia Cárdenas Ruiz', cc: '52863378', segmento: 'Finanzas Personales', nacimiento: '1986-04-03', genero: 'Femenino', profesion: 'Contadora', correo: 'natalia.cardenas@example.com', celular: '3015583378', ciudad: 'Barranquilla', pais: 'Colombia', perfilRiesgo: 'Conservador', pep: false, beneficioTributario: false, investEd: false, semanasCotizadas: 690, grupoReforma: 'Sistema de pilares', saldo: 95300000, retirosEnCurso: 2, productos: [{ nombre: 'Fondo de inversión colectiva', contrato: '10621148', programa: 'Capital', saldo: 60300000, inicio: '2017-03-03' }, { nombre: 'Cesantías', contrato: '30284471', programa: 'Ahorro', saldo: 35000000, inicio: '2011-09-19' }], ultima: 'hace 3 meses', proximo: 'Vencido · 20 nov', vencido: true, etiqueta: 'Retiro solicitado', oportunidades: ['ret'] },
  { nombre: 'Felipe Ospina Arango', cc: '79584026', segmento: 'Privilegio', nacimiento: '1979-12-08', genero: 'Masculino', profesion: 'Abogado', correo: 'felipe.ospina@example.com', celular: '3186640026', ciudad: 'Bogotá', pais: 'Colombia', perfilRiesgo: 'Agresivo', pep: false, beneficioTributario: true, investEd: true, semanasCotizadas: 1020, grupoReforma: 'Transición', saldo: 540800000, retirosEnCurso: 0, tirMfund: 8.46, productos: [{ nombre: 'Multifund', contrato: '10416672', programa: 'Tributario', portafolio: 'Strategist', saldo: 300000000, inicio: '2014-12-01' }, { nombre: 'Pensión obligatoria', contrato: '20155390', programa: 'Retiro', saldo: 190800000, inicio: '2002-03-11' }, { nombre: 'Skandia Vida Unit Linked', contrato: '40711236', programa: 'Capital + Seguro', saldo: 50000000, inicio: '2020-05-05' }], ultima: 'hace 1 semana', proximo: '15 dic', etiqueta: 'Prioridad venta', oportunidades: ['cum'] },
  { nombre: 'Paula Andrea Salazar', cc: '1032450251', segmento: 'Privilegio', nacimiento: '1993-02-27', genero: 'Femenino', profesion: 'Odontóloga', correo: 'paula.salazar@example.com', celular: '3229150251', ciudad: 'Bucaramanga', pais: 'Colombia', perfilRiesgo: 'Moderado', pep: false, beneficioTributario: true, investEd: true, semanasCotizadas: 480, grupoReforma: 'Sistema de pilares', saldo: 210450000, retirosEnCurso: 0, tirMfund: 6.73, productos: [{ nombre: 'Multifund', contrato: '10738805', programa: 'Educación', portafolio: 'Especial', saldo: 140450000, inicio: '2019-01-15' }, { nombre: 'Cesantías', contrato: '30519962', programa: 'Ahorro', saldo: 70000000, inicio: '2016-02-14' }], ultima: 'hace 5 días', proximo: 'Sin agendar', etiqueta: 'Campaña tributaria', oportunidades: ['camp'] },
  { nombre: 'Mauricio Pinzón Vélez', cc: '80125431', segmento: 'Finanzas Personales', nacimiento: '1978-09-10', genero: 'Masculino', profesion: 'Docente', correo: 'mauricio.pinzon@example.com', celular: '3045327431', ciudad: 'Pereira', pais: 'Colombia', perfilRiesgo: 'Conservador', pep: false, beneficioTributario: false, investEd: false, semanasCotizadas: 940, grupoReforma: 'Transición', saldo: 67200000, retirosEnCurso: 1, tirMfund: -1.24, productos: [{ nombre: 'Multifund', contrato: '10764420', programa: 'Capital', portafolio: 'Strategist', saldo: 67200000, inicio: '2020-08-18' }], ultima: 'hace 2 meses', proximo: 'Vencido · 25 nov', vencido: true, etiqueta: 'Queja SAC', oportunidades: ['ret'] },
  { nombre: 'Juana Tique Herrera', cc: '1001278502', segmento: 'Finanzas Personales', nacimiento: '2006-06-30', genero: 'Femenino', profesion: 'Estudiante', correo: 'juana.tique@example.com', celular: '3138890502', ciudad: 'Ibagué', pais: 'Colombia', perfilRiesgo: 'Moderado', pep: false, beneficioTributario: false, investEd: false, semanasCotizadas: 40, grupoReforma: 'Sistema de pilares', saldo: 4800000, retirosEnCurso: 0, productos: [{ nombre: 'Fondo de inversión colectiva', contrato: '10988173', programa: 'Capital', saldo: 4800000, inicio: '2026-07-01' }], ultima: 'nunca', proximo: 'Sin agendar', etiqueta: 'Nuevo cliente', oportunidades: ['cross'] },
  { nombre: 'Hanna García Lozano', cc: '52918585', segmento: 'Privilegio', nacimiento: '1977-12-20', genero: 'Femenino', profesion: 'Arquitecta', correo: 'hanna.garcia@example.com', celular: '3176614585', ciudad: 'Madrid', pais: 'España', perfilRiesgo: 'Moderado', pep: false, beneficioTributario: true, investEd: true, semanasCotizadas: 1100, grupoReforma: 'Transición', saldo: 388900000, retirosEnCurso: 0, tirMfund: 10.02, productos: [{ nombre: 'Multifund', contrato: '10359921', programa: 'Capital + Seguro', portafolio: 'Especial', saldo: 210000000, inicio: '2013-06-06' }, { nombre: 'Pensión obligatoria', contrato: '20068435', programa: 'Retiro', saldo: 128900000, inicio: '2001-10-10' }, { nombre: 'Fondo de inversión colectiva', contrato: '50842207', programa: 'Capital', saldo: 50000000, inicio: '2022-04-04' }], ultima: 'hace 4 días', proximo: '10 dic', etiqueta: 'Pensión', oportunidades: ['pen', 'cum'] },
];

// ── Vista gráficas ──

export const PERIODO = '30 nov al 6 dic';

export interface Kpi {
  readonly etiqueta: string;
  readonly valor: string;
  readonly nota: string;
  readonly tono: 'brand' | 'warning' | 'danger' | 'neutro';
}

export const KPIS: readonly Kpi[] = [
  { etiqueta: 'Clientes en tu cartera', valor: '43.318', nota: '▲ 124 este mes', tono: 'brand' },
  { etiqueta: 'Oportunidades abiertas', valor: '7', nota: '49 clientes en retención', tono: 'warning' },
  { etiqueta: 'Seguimientos vencidos', valor: '18', nota: '▲ 5 desde la semana pasada', tono: 'danger' },
  { etiqueta: 'Cumpleaños este mes', valor: '596', nota: '23 esta semana', tono: 'neutro' },
];

export type Rango = '1M' | '3M' | '6M' | '1A';
export const RANGOS: readonly Rango[] = ['1M', '3M', '6M', '1A'];
export const ETIQUETAS_RANGO: Readonly<Record<Rango, readonly string[]>> = {
  '1M': ['6 nov', '13 nov', '20 nov', '27 nov', '4 dic'],
  '3M': ['sep', 'oct', 'oct', 'nov', 'dic'],
  '6M': ['jun', 'ago', 'sep', 'oct', 'dic'],
  '1A': ['dic 25', 'mar 26', 'jun 26', 'sep 26', 'dic 26'],
};
/** Saldo administrado actual de la cartera (último punto de la serie). */
export const SALDO_ACTUAL = 1.21e12;

/** Tasa de contacto: % por día de la semana (null = aún no llega). Hoy es miércoles. */
export const CONTACTO = {
  tasa: 54,
  meta: 55,
  contactados: 58,
  pendientes: 49,
  dias: [
    ['Lun', 43],
    ['Mar', 84],
    ['Mié', null],
    ['Jue', null],
    ['Vie', null],
    ['Sáb', null],
    ['Dom', null],
  ] as readonly (readonly [string, number | null])[],
  hoy: 2,
};

export interface Movimiento {
  readonly hora: string;
  readonly dia: string;
  readonly cliente: string;
  readonly tipo: string;
  readonly monto: string;
  readonly entrada: boolean;
  readonly producto: string;
}

export const MOVIMIENTOS: readonly Movimiento[] = [
  { hora: '12:03', dia: '2 dic', cliente: 'Jorge Iván Duque', tipo: 'Aporte', monto: '$ 25.000.000', entrada: true, producto: 'Multifund' },
  { hora: '22:33', dia: '1 dic', cliente: 'Natalia Cárdenas Ruiz', tipo: 'Retiro parcial', monto: '$ 8.000.000', entrada: false, producto: 'Multifund' },
  { hora: '16:10', dia: '1 dic', cliente: 'Laura Restrepo Gómez', tipo: 'Aporte', monto: '$ 4.500.000', entrada: true, producto: 'Pensión voluntaria' },
  { hora: '10:42', dia: '1 dic', cliente: 'Mauricio Pinzón Vélez', tipo: 'Solicitud de traslado', monto: '$ 67.200.000', entrada: false, producto: 'Multifund' },
  { hora: '09:15', dia: '30 nov', cliente: 'Felipe Ospina Arango', tipo: 'Aporte', monto: '$ 1.200.000', entrada: true, producto: 'Cesantías' },
  { hora: '18:27', dia: '29 nov', cliente: 'Paula Andrea Salazar', tipo: 'Aporte', monto: '$ 800.000', entrada: true, producto: 'Multifund' },
];

/** Clientes de la cartera por segmento, en el orden de Radiografía (suman TOTAL_CLIENTES). */
export const CLIENTES_SEGMENTO: readonly { segmento: Segmento; clientes: number }[] = [
  { segmento: 'Finanzas Personales', clientes: 36840 },
  { segmento: 'Privilegio', clientes: 5612 },
  { segmento: 'Elite', clientes: 798 },
  { segmento: 'Wealth', clientes: 68 },
];

export const TUTORIALES: readonly { titulo: string; duracion: string; visto: boolean }[] = [
  { titulo: 'Tasa de contacto: ¿cómo funciona?', duracion: '1:10', visto: true },
  { titulo: 'Oportunidades para ti', duracion: '1:56', visto: false },
  { titulo: 'Lee el saldo de tu cartera', duracion: '1:21', visto: false },
];

/** Clientes nuevos y perdidos por año en la cartera del asesor (2026 va hasta hoy). */
export const EVOLUCION: readonly { anio: string; nuevos: number; perdidos: number; parcial?: boolean }[] = [
  { anio: '2024', nuevos: 3120, perdidos: 1410 },
  { anio: '2025', nuevos: 2640, perdidos: 1780 },
  { anio: '2026', nuevos: 1950, perdidos: 1890, parcial: true },
];

/** Clientes de la cartera con 1, 2, 3 y 4 o más productos (suman TOTAL_CLIENTES). */
export const PRODUCTOS_POR_CLIENTE: readonly number[] = [25124, 10396, 5198, 2600];

/** Clientes de la cartera por rango de edad (suman TOTAL_CLIENTES). */
export const EDADES: readonly { rango: string; clientes: number }[] = [
  { rango: '18–30', clientes: 5630 },
  { rango: '31–45', clientes: 15161 },
  { rango: '46–60', clientes: 14295 },
  { rango: 'Más de 60', clientes: 8232 },
];
