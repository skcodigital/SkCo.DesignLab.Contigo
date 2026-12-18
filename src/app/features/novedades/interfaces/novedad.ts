/** Tipo de novedad, como en los filtros del Centro de novedades. */
export type TipoNovedad = 'Nuevo' | 'Mejora' | 'Corrección';

/** Edición semanal en la que llegó la novedad. */
export type Semana = 'actual' | 'anterior';

/** Destino de «Probar ahora en Contigo». */
export interface DestinoNovedad {
  readonly ruta: string;
  readonly query?: Readonly<Record<string, string>>;
}

/** Algo que llegó a Contigo: qué es, dónde está y cómo usarlo en 3 pasos. */
export interface Novedad {
  readonly id: string;
  readonly tipo: TipoNovedad;
  readonly semana: Semana;
  readonly titulo: string;
  /** Una línea para el módulo de Inicio. */
  readonly resumen: string;
  /** El párrafo del encabezado de la guía: qué cambia para el asesor. */
  readonly descripcion: string;
  /** Dónde está en Contigo, de lo general a lo particular (p. ej. «Comercial › Simuladores»). */
  readonly donde: readonly string[];
  readonly pasos: readonly string[];
  readonly probar: DestinoNovedad;
}

export interface EdicionSemanal {
  readonly semana: Semana;
  readonly titulo: string;
  /** «30 nov al 4 dic» */
  readonly rango: string;
}
