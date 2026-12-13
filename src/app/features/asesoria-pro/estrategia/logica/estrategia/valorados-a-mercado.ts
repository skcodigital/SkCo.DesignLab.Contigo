// Portafolios valorados a precios de mercado y cerrados hasta su vencimiento: los certificados a término (CAT), el
// Inmobiliario CPA, Renta Fija 2030 y los FVP Especial JP2025 y RM 2023. Funciones puras.
//
// Contigo no los marca ni trae su vencimiento o su rentabilidad objetivo: se identifican por el nombre del portafolio y
// el vencimiento sale del nombre ("CAT 30/04/2027", "CAT_Renta_Fija_Abril_2030-I"); si no lo trae, queda por confirmar.
//
// Port parcial de Wealth Navigator (wealth-planning/lib/consolidation/valoradosAMercado.ts): solo lo que usa el
// calibrador de la revisión de estrategia (reconocerlos por el nombre).

export type TipoValoradoAMercado =
  'certificado-a-termino' | 'inmobiliario-cpa' | 'renta-fija-2030' | 'fvp-especial';

export interface Vencimiento {
  /** ISO date. Con precisión de mes, el último día del mes (lo más tarde que puede vencer) */
  fecha: string;
  /** El nombre trae el día ("CAT 30/04/2027") o solo el mes y el año ("Abril_2030") */
  precision: 'dia' | 'mes';
}

export interface ValoradoAMercado {
  tipo: TipoValoradoAMercado;
  /** null: el nombre no lo trae ("CAT 12mesesL") */
  vencimiento: Vencimiento | null;
  /** En % efectivo anual. Pendiente: Contigo no la trae */
  rentabilidadObjetivo: number | null;
}

/** "CAT" como palabra: "CAT 30/04/2027", "CAT_Renta_Fija…", "Fpv Cat 2029"; no "Educativo" ni "Catalina" */
const CAT = /(^|[^a-záéíóúñ])cat([^a-záéíóúñ]|$)/i;
const INMOBILIARIO_CPA = /inmobiliario[\s._-]*cpa/i;
/** "Renta Fija 2030", "Fpv Especial Renta Fija 2030"; no "Renta Fija Colombia" ni "RF 2029" */
const RENTA_FIJA_2030 = /renta[\s._-]*fija[\s._-]*2030(?!\d)/i;

/**
 * FVP Especial que Contigo informa como cerrados (todo su saldo está en «Saldo en fondos cerrados»): "FVP_Especial_JP2025"
 * y "FVP_Especial_RM_2023". El año del nombre no es su vencimiento: queda por confirmar
 */
const FVP_ESPECIAL_CERRADO = /fvp[\s._-]*especial[\s._-]*(jp[\s._-]*2025|rm[\s._-]*2023)(?!\d)/i;

/** ¿Es un portafolio valorado a mercado y cerrado hasta su vencimiento? null si no */
export function valoradoAMercado(nombre: string): ValoradoAMercado | null {
  if (FVP_ESPECIAL_CERRADO.test(nombre))
    return { tipo: 'fvp-especial', vencimiento: null, rentabilidadObjetivo: null };
  const tipo: TipoValoradoAMercado | null = CAT.test(nombre)
    ? 'certificado-a-termino'
    : INMOBILIARIO_CPA.test(nombre)
      ? 'inmobiliario-cpa'
      : RENTA_FIJA_2030.test(nombre)
        ? 'renta-fija-2030'
        : null;
  if (!tipo) return null;
  return { tipo, vencimiento: vencimientoDelNombre(nombre), rentabilidadObjetivo: null };
}

const MESES = [
  ['enero', 'ene'],
  ['febrero', 'feb'],
  ['marzo', 'mar'],
  ['abril', 'abr'],
  ['mayo', 'may'],
  ['junio', 'jun'],
  ['julio', 'jul'],
  ['agosto', 'ago'],
  ['septiembre', 'sep', 'sept', 'setiembre'],
  ['octubre', 'oct'],
  ['noviembre', 'nov'],
  ['diciembre', 'dic'],
] as const;

const dos = (n: number) => String(n).padStart(2, '0');

/** Fecha válida en ISO, o null (31/02 no existe) */
function iso(anio: number, mes: number, dia: number): string | null {
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  return d.getUTCFullYear() === anio && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia
    ? `${anio}-${dos(mes)}-${dos(dia)}`
    : null;
}

/** "CAT 30/04/2027" → 2027-04-30 · "CAT 26/04/30" → 2030-04-26 · "…_Abril_2030-I" → abril de 2030 · si no, null */
export function vencimientoDelNombre(nombre: string): Vencimiento | null {
  const dmy = /(?:^|\D)(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?!\d)/.exec(nombre);
  if (dmy) {
    const anio = Number(dmy[3]) + (dmy[3]!.length === 2 ? 2000 : 0);
    const fecha = iso(anio, Number(dmy[2]), Number(dmy[1]));
    return fecha ? { fecha, precision: 'dia' } : null;
  }
  const minus = nombre.toLowerCase();
  for (let i = 0; i < MESES.length; i++) {
    for (const m of MESES[i]!) {
      const r = new RegExp(`(?:^|[^a-záéíóúñ])${m}[\\s._-]*(?:de[\\s._-]*)?(\\d{4})(?!\\d)`).exec(
        minus,
      );
      if (r) {
        const anio = Number(r[1]);
        const ultimo = new Date(Date.UTC(anio, i + 1, 0)).getUTCDate();
        return { fecha: `${anio}-${dos(i + 1)}-${dos(ultimo)}`, precision: 'mes' };
      }
    }
  }
  return null;
}
