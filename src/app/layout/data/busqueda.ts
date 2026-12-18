import { RUTAS } from '@core/constants/rutas';

export enum TipoResultado {
  Cliente = 'cliente',
  Empresa = 'empresa',
  Caso = 'caso',
}

export interface ResultadoBusqueda {
  id: string;
  tipo: TipoResultado;
  titulo: string;
  detalle: string;
  /** Texto adicional por el que también se encuentra (ID, celular, correo, contrato, NIT, número de caso…). */
  claves: string;
  /** Ruta en el laboratorio; `null` = aún no está (se avisa al elegirlo). */
  ruta: string | null;
  /** Segmento del cliente (tag gris). */
  segmento?: string;
  /** Lo atiende el equipo del asesor (tag «Cliente de tu equipo» / filtro «De tu equipo»). */
  deTuEquipo?: boolean;
  /** Estado del caso (tag). */
  estado?: string;
}

const cliente = (
  id: string,
  titulo: string,
  cedula: string,
  segmento: string,
  deTuEquipo: boolean,
  extra = '',
): ResultadoBusqueda => ({
  id,
  tipo: TipoResultado.Cliente,
  titulo,
  detalle: 'Cédula de ciudadanía · ' + cedula,
  claves: `${cedula} ${extra}`,
  ruta: null,
  segmento,
  deTuEquipo,
});

/**
 * Directorio del buscador (datos ficticios): clientes, empresas y casos. Solo Óscar, las empresas de la
 * radiografía y nada más tienen pantalla en el laboratorio; el resto avisa al elegirlo.
 */
export const DIRECTORIO: readonly ResultadoBusqueda[] = [
  {
    id: 'oscar',
    tipo: TipoResultado.Cliente,
    titulo: 'Óscar Camilo Hernández Ramírez',
    detalle: 'Cédula de ciudadanía · 111111111',
    claves: 'oscar camilo hernandez ramirez 111111111 3044444444 oschernandez@gmail.com 100000063061',
    ruta: `/${RUTAS.ficha}`,
    segmento: 'Privilegio',
    deTuEquipo: true,
  },
  {
    id: 'empresa-abc',
    tipo: TipoResultado.Empresa,
    titulo: 'Empresa ABC S.A.',
    detalle: 'NIT. 900.456.789-1 · 1.250 empleados',
    claves: 'abc s.a. sa empresa 900456789 9004567891',
    ruta: `/${RUTAS.radiografia}`,
  },
  {
    id: 'empresa-xyz',
    tipo: TipoResultado.Empresa,
    titulo: 'Empresa XYZ S.A.S.',
    detalle: 'NIT. 901.234.567-8 · 120 empleados',
    claves: 'xyz s.a.s. sas empresa 901234567 9012345678',
    ruta: `/${RUTAS.radiografia}?plan=sin`,
  },
  cliente('andres-rojas', 'Andrés Felipe Rojas Mejía', '1020345678', 'Elite', true, '3105550101 arojas@correo.com'),
  cliente('fernando-gomez', 'Fernando Gómez Lara', '79345112', 'Finanzas Personales', true, '3115550102'),
  cliente('alejandra-ruiz', 'Alejandra Ruiz Pardo', '52890431', 'Finanzas Personales', false, '3125550103'),
  cliente('sandra-ospina', 'Sandra Milena Ospina Gil', '43210987', 'Elite', true, '3135550104'),
  cliente('andrea-torres', 'Andrea Torres Vélez', '1032456789', 'Finanzas Personales', true, '3145550105'),
  cliente('leandro-castano', 'Leandro Castaño Ríos', '80123456', 'Finanzas Personales', false, '3155550106'),
  cliente('miranda-lopez', 'Miranda López Herrera', '1019876543', 'Privilegio', false, '3165550107'),
  cliente('hernando-salas', 'Hernando Salas Duque', '19456123', 'Wealth', true, '3175550108'),
  cliente('camila-andrade', 'Camila Andrade Restrepo', '1037654321', 'Privilegio', false, '3185550109'),
  cliente('diana-cortes', 'Diana Cortés Rojas', '52345678', 'Privilegio', true, '3195550110'),
  cliente('juliana-patino', 'Juliana Patiño Gómez', '1088123456', 'Finanzas Personales', false, '3205550111'),
  {
    id: 'caso-1245',
    tipo: TipoResultado.Caso,
    titulo: 'Caso 2026-001245',
    detalle: 'Retiro parcial · Óscar Camilo Hernández Ramírez',
    claves: '2026001245 1245 retiro parcial oscar hernandez',
    ruta: null,
    estado: 'En gestión',
    deTuEquipo: true,
  },
  {
    id: 'caso-1198',
    tipo: TipoResultado.Caso,
    titulo: 'Caso 2026-001198',
    detalle: 'Actualización de datos · Andrea Torres Vélez',
    claves: '2026001198 1198 actualizacion datos andrea torres',
    ruta: null,
    estado: 'Abierto',
    deTuEquipo: true,
  },
  {
    id: 'caso-0987',
    tipo: TipoResultado.Caso,
    titulo: 'Caso 2026-000987',
    detalle: 'Certificado tributario · Leandro Castaño Ríos',
    claves: '2026000987 987 certificado tributario leandro castano',
    ruta: null,
    estado: 'Cerrado',
    deTuEquipo: false,
  },
];

/** Recientes con los que arranca el buscador (luego se suman los que el asesor elige). */
export const RECIENTES_INICIALES: readonly string[] = ['oscar', 'empresa-abc'];

/** «Elementos recientes» iniciales como resultados. */
export const RECIENTES: readonly ResultadoBusqueda[] = RECIENTES_INICIALES.map(
  (id) => DIRECTORIO.find((r) => r.id === id) as ResultadoBusqueda,
);

/** Cuántos resultados se muestran antes de «Ver todos los resultados». */
export const MAX_VISIBLES = 6;
/** Cuántos recientes se recuerdan. */
export const MAX_RECIENTES = 5;
