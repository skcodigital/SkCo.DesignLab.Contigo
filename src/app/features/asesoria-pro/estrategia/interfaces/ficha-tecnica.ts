/**
 * La ficha técnica de un portafolio (formato de la Superintendencia Financiera que publica Skandia) o, si no tiene, su
 * informe mensual, ya leída. Cada cifra es la del documento: lo que no se encuentra queda en null.
 */

/** Participación en %, como la escribe la ficha (28.91 = 28,91 %); `menor`: la ficha dice «< 0.01%» */
export interface Participacion {
  nombre: string;
  pct: number;
  menor?: true;
}

/** La ficha trae mes, trimestre, 1 año, 5 años y año corrido; el informe mensual, 6 meses, 2 años y desde el inicio */
export type PeriodoFicha = 'mes' | 'trimestre' | '6m' | '1a' | '2a' | '5a' | 'ytd' | 'inicio';

/** De qué documento salió la lectura: la ficha técnica o su informe mensual */
export type TipoDocumentoFicha = 'ficha_tecnica' | 'informe_mensual';

/** Una fila de rentabilidad o volatilidad: portafolio y benchmark en % (null si la ficha trae «-») */
export interface Comparado {
  periodo: PeriodoFicha;
  portafolio: number | null;
  benchmark: number | null;
}

export interface InversionPrincipal {
  emisor: string;
  tipo: string | null;
  sector: string | null;
  pct: number;
  menor?: true;
}

export interface FichaTecnica {
  nombre: string | null;
  /** yyyy-mm-dd */
  corte: string | null;
  inicioOperaciones: string | null;
  vencimiento: string | null;
  /** Valor del portafolio en millones de pesos */
  valorMillones: number | null;
  participes: number | null;
  plazoPermanencia: string | null;
  calificacion: string | null;
  objetivo: string | null;
  estrategia: string | null;
  horizonte: string | null;
  indiceReferencia: { texto: string; componentes: Participacion[] } | null;
  costos: {
    comisionPct: number | null;
    remuneracionPct: number | null;
    gastosPct: number | null;
    totalesPct: number | null;
    /** Lo que pasa con $1.000.000 en un año */
    ejemplo: { inicial: number; rendimientos: number; gastos: number; final: number } | null;
  };
  rentabilidad: Comparado[];
  volatilidad: Comparado[];
  clases: Participacion[];
  calificaciones: Participacion[];
  sectores: Participacion[];
  principales: InversionPrincipal[];
  /** Lo que no se pudo leer, en palabras para el asesor */
  avisos: string[];
  /** Sin el campo: ficha técnica */
  tipoDocumento?: TipoDocumentoFicha;
  /** Composición por moneda sin cobertura cambiaria («COP», «USD», «EUR», «OTROS»): solo la trae el informe mensual */
  monedas?: Participacion[];
  /** Composición por indicador (acciones, tasa fija, UVR, IPC, IBR…): solo la trae el informe mensual */
  indicadores?: Participacion[];
  /** Las notas de la rentabilidad tal cual (desde cuándo se calcula, su corte y la fuente) */
  notaRentabilidad?: string | null;
}
