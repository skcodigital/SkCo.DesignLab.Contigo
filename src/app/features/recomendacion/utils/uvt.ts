import { TEXTOS_ASISTENTE } from '../constants/textos-asistente';
import { UVT_RP } from '../data/textos-legales';

/** Pesos sin decimales con separador de miles colombiano */
export const cop = (n: number): string => '$' + Math.round(n).toLocaleString('es-CO');

/** Anota el equivalente en pesos junto a cada umbral en UVT de un texto */
export function uvtEnPesos(texto: string): string {
  return texto.replace(
    /(\(?)([\d]{1,3}(?:\.[\d]{3})*,[\d]+|\d+)(\)?)\s*UVT([.,;:]?)/g,
    (coincidencia, abre: string, numero: string, cierra: string, puntuacion: string) => {
      const v = parseFloat(numero.replace(/\./g, '').replace(',', '.'));
      if (!isFinite(v)) return coincidencia;
      return `${abre}${numero}${cierra} ${TEXTOS_ASISTENTE.uvt.enPesos(cop(v * UVT_RP.valor))}${puntuacion || ','}`;
    },
  );
}

export const uvtNota = (): string => TEXTOS_ASISTENTE.uvt.nota(UVT_RP.anio, cop(UVT_RP.valor));
