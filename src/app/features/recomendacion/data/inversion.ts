// Plazos, objetivos y mezclas Skandia Invested del paso «Recomendación profesional» (valores de producción).

export type PerfilRiesgo = 'Prudente' | 'Observador' | 'Arriesgado';
export type PlazoInversion = 'corto' | 'medio' | 'largo' | 'muylargo';
export type ObjetivoInversion = 'puntual' | 'ahorro';
export type MezclaId = 'CAUTA' | 'DISCRETA' | 'PACIENTE' | 'DINÁMICA' | 'DECIDIDA' | 'AUDAZ';

export interface OpcionPlazo {
  id: PlazoInversion;
  etiqueta: string;
}

export interface OpcionObjetivo {
  id: ObjetivoInversion;
  etiqueta: string;
  descripcion: string;
}

export interface ReglaMezcla {
  perfil: PerfilRiesgo;
  plazo: PlazoInversion;
  objetivo: ObjetivoInversion;
  mezcla: MezclaId;
}

export const PLAZOS: readonly OpcionPlazo[] = [
  { id: 'corto', etiqueta: 'Menos de 1 año' },
  { id: 'medio', etiqueta: 'Entre 1 y 2 años' },
  { id: 'largo', etiqueta: 'Entre 2 y 5 años' },
  { id: 'muylargo', etiqueta: 'Más de 5 años' },
];

export const OBJETIVOS: readonly OpcionObjetivo[] = [
  {
    id: 'puntual',
    etiqueta: 'Puntual',
    descripcion: 'Una meta específica en el tiempo (un viaje, una cuota, un proyecto).',
  },
  {
    id: 'ahorro',
    etiqueta: 'Ahorro e inversión',
    descripcion: 'Construir patrimonio de forma constante en el tiempo.',
  },
];

function armarReglas(): ReglaMezcla[] {
  const reglas: ReglaMezcla[] = [];
  const agregar = (perfil: PerfilRiesgo, plazo: PlazoInversion, mezcla: MezclaId) =>
    (['puntual', 'ahorro'] as const).forEach((objetivo) =>
      reglas.push({ perfil, plazo, objetivo, mezcla }),
    );

  (['Prudente', 'Observador', 'Arriesgado'] as const).forEach((p) => agregar(p, 'corto', 'CAUTA'));
  agregar('Prudente', 'medio', 'DISCRETA');
  agregar('Prudente', 'largo', 'PACIENTE');
  agregar('Prudente', 'muylargo', 'PACIENTE');
  agregar('Observador', 'medio', 'PACIENTE');
  agregar('Observador', 'largo', 'DINÁMICA');
  agregar('Arriesgado', 'medio', 'DINÁMICA');
  agregar('Observador', 'muylargo', 'DECIDIDA');
  agregar('Arriesgado', 'largo', 'DECIDIDA');
  agregar('Arriesgado', 'muylargo', 'AUDAZ');
  return reglas;
}

/** Perfil × plazo × objetivo → mezcla (mismas reglas de segmentación del servicio Skandia Invested) */
export const REGLAS_MEZCLA: readonly ReglaMezcla[] = armarReglas();

/** Composición de cada mezcla: [portafolio del FVP, %] */
export const COMPOSICION_MEZCLAS: Readonly<
  Record<MezclaId, readonly (readonly [string, number])[]>
> = {
  CAUTA: [
    ['Skandia Strategist Liquidez Colombia', 81.5],
    ['Skandia Especial Vista', 18.5],
  ],
  DISCRETA: [
    ['Skandia Strategist Conservador', 40],
    ['Skandia Strategist Liquidez Colombia', 33.3],
    ['Skandia PRO', 15.5],
    ['Skandia Liquidez USA', 5],
    ['Skandia Strategist Moderado', 4.2],
    ['Skandia Acciones USA', 1],
    ['Skandia Strategist Acciones Colombia', 0.5],
    ['Skandia Acciones Nuevas Tecnologías', 0.5],
  ],
  PACIENTE: [
    ['Skandia Strategist Conservador', 31.9],
    ['Skandia PRO', 21.5],
    ['Skandia Strategist Liquidez Colombia', 21.4],
    ['Skandia Strategist Moderado', 6.9],
    ['Skandia Liquidez USA', 6],
    ['Skandia Strategist Inversión Mundo Sostenible Mayor Riesgo', 5],
    ['Skandia Acciones Global', 2],
    ['Skandia Acciones Mercados Emergentes', 1.8],
    ['Skandia Strategist Acciones Colombia', 1.5],
    ['Skandia Acciones USA', 1],
    ['Skandia Acciones Nuevas Tecnologías', 1],
  ],
  DINÁMICA: [
    ['Skandia PRO', 22.7],
    ['Skandia Strategist Conservador', 22.5],
    ['Skandia Strategist Liquidez Colombia', 14],
    ['Skandia Strategist Inversión Mundo Sostenible Mayor Riesgo', 8],
    ['Skandia Strategist Moderado', 7.3],
    ['Skandia Liquidez USA', 5],
    ['Skandia Acciones Nuevas Tecnologías', 4],
    ['Skandia Strategist Acciones Colombia', 3.5],
    ['Skandia Acciones Mercados Emergentes', 3],
    ['Skandia Oportuno', 3],
    ['Skandia Acciones Global', 2.5],
    ['Skandia Bonos Colombia Plus', 2],
    ['Skandia Acciones USA', 1.5],
    ['Skandia Commodities', 1],
  ],
  DECIDIDA: [
    ['Skandia PRO', 20.5],
    ['Skandia Strategist Inversión Mundo Sostenible Mayor Riesgo', 15],
    ['Skandia Strategist Conservador', 13.5],
    ['Skandia Strategist Moderado', 12.5],
    ['Skandia Liquidez USA', 6.5],
    ['Skandia Strategist Liquidez Colombia', 6],
    ['Skandia Oportuno', 5],
    ['Skandia Strategist Acciones Colombia', 4],
    ['Skandia Acciones Global', 4],
    ['Skandia Acciones Nuevas Tecnologías', 4],
    ['Skandia Acciones Mercados Emergentes', 3.5],
    ['Skandia Commodities', 2],
    ['Skandia Bonos Colombia Plus', 2],
    ['Skandia Acciones USA', 1.5],
  ],
  AUDAZ: [
    ['Skandia Strategist Inversión Mundo Sostenible Mayor Riesgo', 24.2],
    ['Skandia Acciones Global', 14.4],
    ['Skandia PRO', 13.5],
    ['Skandia Liquidez USA', 9.4],
    ['Skandia Oportuno', 8],
    ['Skandia Commodities', 5],
    ['Skandia Strategist Acciones Colombia', 4.5],
    ['Skandia Acciones Mercados Emergentes', 4.5],
    ['Skandia Acciones Nuevas Tecnologías', 4.5],
    ['Skandia Strategist Conservador', 4],
    ['Skandia Acciones USA', 3.5],
    ['Skandia Strategist Moderado', 2],
    ['Skandia Bonos Colombia Plus', 2],
    ['Skandia Strategist Liquidez Colombia', 0.5],
  ],
};

export const NOTA_INVESTED =
  'La mezcla sugerida está alineada con la composición actual del servicio Skandia Invested y constituye la recomendación oficial de Skandia para tu perfil, tu plazo y tu objetivo. Es una foto del momento: no se rebalancea sola. Si quieres que tus inversiones se ajusten de forma automática a lo largo del tiempo y prefieres delegar la gestión de tus inversiones en nuestros expertos, puedes activar el servicio Skandia Invested desde el portal de clientes.';
