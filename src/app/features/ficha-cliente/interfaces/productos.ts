/**
 * Productos de Óscar con ficha propia: Multifund (fondo voluntario de pensión), FIC (fondo de inversión colectiva)
 * y CPA (FIC Inmobiliario Cerrado «Comprar para arrendar»).
 */
export type TipoProducto = 'mf' | 'fic' | 'cpa';

/** Fila de producto dentro de una categoría de la pestaña Productos. */
export interface ProductoResumen {
  readonly tipo: TipoProducto;
  readonly edicion?: string;
  readonly nombre: string;
  readonly emoji?: string;
  readonly contrato: string;
  readonly tag?: string;
  readonly fondo: string;
  readonly saldoTotal: string;
}

export interface CategoriaProductos {
  readonly id: string;
  readonly nombre: string;
  readonly icono: IconoCategoria;
  readonly abierta: boolean;
  readonly productos: readonly ProductoResumen[];
}

export type IconoCategoria = 'ahorro' | 'seguros';

/** Ficha del producto (contrato) que se abre desde Productos. */
export interface DetalleProducto {
  readonly tipo: TipoProducto;
  readonly nombre: string;
  readonly emoji?: string;
  /** Número de contrato sin "#". */
  readonly contrato: string;
  readonly fondo: string;
  readonly administradora: string;
  /** Tag del plan (solo Multifund). */
  readonly tag?: string;
  readonly saldoTotal: string;
  /** Saldo para retiro (el FIC Inmobiliario Cerrado no lo muestra). */
  readonly saldoRetiro?: string;
  /** Etiqueta del saldo principal (por defecto «Saldo total»; CPA: «Capital + Valorización»). */
  readonly etiquetaSaldo?: string;
  /** Etiqueta de los rendimientos en la evolución (por defecto «Rendimientos totales»). */
  readonly etiquetaRendimientos?: string;
  readonly capital: string;
  readonly rendimientos: string;
  /** Porcentaje del saldo que son rendimientos (dona de evolución). */
  readonly pctRendimientos: number;
  /** Beneficio de permanencia (solo Multifund). */
  readonly beneficio?: {
    readonly saldoSinPerder: string;
    readonly acumulado: string;
    readonly devuelto: string;
    readonly creditoPreaprobado: string;
  };
  /** Rentas pagadas al cliente (solo CPA): valor, cantidad de pagos y cuenta destino. */
  readonly rentas?: {
    readonly valor: string;
    readonly cantidad: number;
    readonly destino: string;
  };
  /** Etiqueta de la sección "Cuentas y débito" (en el FIC solo "Cuentas"). */
  readonly etiquetaCuentas: string;
}

/** Movimiento del contrato (tabla de la sección Movimientos del FIC). */
export interface Movimiento {
  readonly tipo: string;
  readonly fecha: string;
  readonly bruto: string;
  readonly neto: string;
}

/** Tipo de movimiento del CPA. */
export type TipoMovimientoCpa = 'rentas' | 'compra' | 'venta' | 'egreso';

/** Movimiento del FIC Inmobiliario Cerrado (tabla de la pestaña Movimientos). */
export interface MovimientoCpa {
  readonly tipo: TipoMovimientoCpa;
  /** Fecha efectiva (dd/mm/aaaa). */
  readonly fecha: string;
  readonly neto: string;
  readonly bruto: string;
}

/** Inmueble del portafolio del FIC Inmobiliario Cerrado «Comprar para arrendar» (pestaña Inmuebles). */
export interface Inmueble {
  readonly id: string;
  /** Nombre corto (tarjeta de la lista). */
  readonly nombre: string;
  /** Nombre completo (detalle). */
  readonly nombreCompleto: string;
  /** Ciudad abreviada del chip (p. ej. «B/quilla»). */
  readonly chip: string;
  readonly ciudad: string;
  readonly participacion: string;
  readonly valorizacion: string;
  readonly ocupacion: string;
  readonly valorCompra: string;
  readonly valorComercial: string;
  readonly arrendatarios: number;
  /** Área bruta arrendable. */
  readonly gla: string;
  readonly anioInversion: number;
  /** Nombre base de la foto en el blob de imágenes (sufijo D escritorio, M móvil). */
  readonly foto: string;
}

/** Pago de rentas al cliente del CPA (pestaña «Tus ingresos»). */
export interface IngresoCpa {
  /** Número del ingreso (el más reciente es el mayor). */
  readonly n: number;
  readonly fecha: string;
  readonly bruto: string;
  readonly neto: string;
  readonly destino: string;
}

/** Dato de solo lectura de la pestaña Detalles (etiqueta + valor). */
export interface DatoDetalle {
  readonly etiqueta: string;
  readonly valor: string;
  /** Texto del «?» que explica el dato. */
  readonly ayuda?: string;
  /** El valor es un enlace: URL pública que abre en otra pestaña ('' = aún sin destino). */
  readonly enlace?: string;
  /** Ocupa las dos columnas (valores largos). */
  readonly ancho?: boolean;
}

/** Persona autorizada en el contrato (ordenante o tercero registrado). */
export interface PersonaContrato {
  readonly nombre: string;
  readonly identificacion: string;
  readonly validoDesde: string;
}

/** Pestaña Detalles del CPA. */
export interface DetallesCpa {
  readonly datos: readonly DatoDetalle[];
  readonly ordenantes: readonly PersonaContrato[];
  readonly terceros: readonly PersonaContrato[];
}

/** Campo de la pestaña Detalles de Multifund: sin valor muestra «No disponible» con el ícono de información. */
export interface CampoDetalleMf {
  readonly etiqueta: string;
  readonly valor: string | null;
}

/** Beneficiario de la póliza de seguro de vida asociada al programa (solo Skandia Capital + Seguros). */
export interface BeneficiarioPoliza {
  readonly nombre: string;
  readonly parentesco: string;
  /** Porcentaje del beneficio, ya formateado (p. ej. «33%»). */
  readonly porcentaje: string;
}

/** Pestaña Detalles de Multifund (como en Contigo): datos del contrato, coberturas del seguro y beneficiarios de la póliza de vida. */
export interface DetallesMf {
  readonly contrato: readonly CampoDetalleMf[];
  readonly coberturas: readonly CampoDetalleMf[];
  /** Beneficiarios de la póliza de vida: solo los trae Skandia Capital + Seguros. */
  readonly beneficiarios?: readonly BeneficiarioPoliza[];
}

/** Cuenta bancaria registrada en el contrato (pestaña Cuentas del CPA). */
export interface CuentaRegistrada {
  readonly banco: string;
  /** Cuenta principal (estrella). */
  readonly principal?: boolean;
  readonly origen: 'Personal' | 'Externa';
  readonly activa: boolean;
  /** Etiquetas de uso (p. ej. «Aportes programados»). */
  readonly usos: readonly string[];
  readonly alias: string;
  readonly numero: string;
  readonly tipo: string;
  /** Titular cuando la cuenta no es del cliente. */
  readonly titular?: string;
}

/** Fila de «Retenciones causadas» del CPA. */
export interface RetencionCpa {
  /** Tarifa («2.5%») o categoría («Exentos», «*NCRGO»). */
  readonly tarifa: string;
  readonly rendimientos: string;
  readonly valor: string;
}

/** Pestaña Retenciones del CPA: filas y total. */
export interface RetencionesCpa {
  readonly filas: readonly RetencionCpa[];
  readonly totalRendimientos: string;
  readonly totalValor: string;
}
