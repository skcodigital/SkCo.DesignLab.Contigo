// El comparador de alternativas con criterios homogéneos: el mismo periodo y el mismo corte de Monitor para todas, la
// composición con las fichas guardadas y las condiciones que publica la ficha de cada portafolio (horizonte, costos y
// permanencia). Lo que una alternativa no tiene queda «sin el dato» y no se compara. Nada aquí proyecta rentabilidad:
// el desempeño pasado no garantiza el futuro. Sin dependencias de la interfaz.
import type { FichaTecnica } from '../../interfaces/ficha-tecnica';
import type { MetricaActivo, MetricasEstrategia } from '../../interfaces/estrategia';
import { familias, monedaExtranjera, type Reparto } from './reparto';

export type TipoAlternativa = 'cliente' | 'mezcla' | 'portafolio';

/** Referencia de una alternativa: «cliente», «mezcla:213» o «portafolio:FOAC01» */
export type RefAlternativa = string;

export const refMezcla = (id: string) => `mezcla:${id}`;
export const refPortafolio = (id: string) => `portafolio:${id.toUpperCase()}`;
export const REF_CLIENTE = 'cliente';

export function tipoDeRef(ref: RefAlternativa): TipoAlternativa {
  return ref === REF_CLIENTE ? 'cliente' : ref.startsWith('mezcla:') ? 'mezcla' : 'portafolio';
}
export const idDeRef = (ref: RefAlternativa) => ref.slice(ref.indexOf(':') + 1);

export interface Alternativa {
  ref: RefAlternativa;
  nombre: string;
  /** «Estrategia Invested de Skandia» para las mezclas */
  etiqueta: string | null;
  /** Composición por dimensión */
  clase: Reparto;
  zona: Reparto;
  moneda: Reparto;
  /** Ficha guardada del portafolio (solo portafolios) */
  ficha: (FichaTecnica & { corte: string }) | null;
}

export interface FilaComparador {
  ref: RefAlternativa;
  tipo: TipoAlternativa;
  nombre: string;
  etiqueta: string | null;
  /** Métricas de Monitor en el periodo (null: no aplica o no llegó) */
  metricas: Pick<MetricaActivo, 'retorno' | 'tea' | 'volatilidad' | 'ratioRetornoRiesgo'> | null;
  /** Por qué no hay métricas, si no las hay */
  sinMetricas: string | null;
  rentaVariable: number;
  rentaFija: number;
  exterior: number;
  /** null: ninguna parte tiene el dato de moneda (las fichas técnicas no lo traen) */
  monedaExtranjera: number | null;
  /** % sin el dato de moneda (solo lo traen los informes mensuales) */
  monedaSinDato: number;
  /** % de la composición por clase sin el dato */
  sinDato: number;
  horizonte: string | null;
  comisionPct: number | null;
  costosTotalesPct: number | null;
  permanencia: string | null;
  corteFicha: string | null;
}

export function filasComparador(
  alternativas: readonly Alternativa[],
  metricas: MetricasEstrategia | null,
): FilaComparador[] {
  return alternativas.map((a) => {
    const tipo = tipoDeRef(a.ref);
    const id = idDeRef(a.ref);
    const m =
      tipo === 'cliente'
        ? null
        : (metricas?.activos.find(
            (x) =>
              x.idReferencia.toUpperCase() === id.toUpperCase() &&
              x.tipoActivo === (tipo === 'mezcla' ? 'mezcla' : 'portafolio_skandia'),
          ) ?? null);
    const f = familias(a.clase);
    return {
      ref: a.ref,
      tipo,
      nombre: a.nombre,
      etiqueta: a.etiqueta,
      metricas: m
        ? {
            retorno: m.retorno,
            tea: m.tea,
            volatilidad: m.volatilidad,
            ratioRetornoRiesgo: m.ratioRetornoRiesgo,
          }
        : null,
      sinMetricas:
        tipo === 'cliente'
          ? 'Su rentabilidad depende de sus aportes y retiros: su TIR está en Composición y desempeño.'
          : m
            ? null
            : 'Monitor no tiene métricas de esta alternativa en el periodo.',
      rentaVariable: f.rentaVariable,
      rentaFija: f.rentaFija,
      exterior: a.zona.partes['internacional'] ?? 0,
      monedaExtranjera: monedaExtranjera(a.moneda),
      monedaSinDato: a.moneda.sinDato,
      sinDato: a.clase.sinDato,
      horizonte: a.ficha?.horizonte ?? null,
      comisionPct: a.ficha?.costos.comisionPct ?? null,
      costosTotalesPct: a.ficha?.costos.totalesPct ?? null,
      permanencia: a.ficha?.plazoPermanencia ?? null,
      corteFicha: a.ficha?.corte ?? null,
    };
  });
}

/** Máximo de alternativas en el comparador (además del cliente hoy) */
export const MAX_COMPARAR = 4;
