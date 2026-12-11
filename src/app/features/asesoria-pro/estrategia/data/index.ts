// Datos ficticios del journey «Revisión de estrategia de inversión» para Óscar: contratos, puntos por portafolio,
// fichas técnicas, valor de unidad, perfil, alternativas, métricas y comparables. Todo es determinista (semillas fijas y
// «hoy» fijo en el 16 de noviembre de 2026) y coherente con los saldos de `asesoria-pro/data/contratos.mock.ts`.
import { CLIENTE } from '../../data/conversaciones.mock';

export { HOY_ESTRATEGIA, AYER_ESTRATEGIA, ULTIMO_DIA_HABIL } from './calendario';
export { CATALOGO, portafolioDe, nombreCorto } from './catalogo.mock';
export type { PortafolioCatalogo, TipoPortafolio } from './catalogo.mock';
export {
  CONTRATOS_ESTRATEGIA,
  contratoEstrategia,
  contratosFicticios,
} from './contratos-estrategia.mock';
export { puntosFicticios } from './puntos';
export { fondosFicticios } from './series';
export { CORTE_FICHAS, CORTE_MES_ANTERIOR, fichasFicticias } from './fichas.mock';
export { MEZCLAS_INVESTED } from './mezclas';
export { PESOS_MEZCLAS_AL, alternativasFicticias } from './alternativas.mock';
export { metricasFicticias } from './metricas.mock';
export { comparablesFicticios, compararFicticio } from './mercado.mock';
export { RECOMENDACION_DE_HOY, perfilFicticio } from './perfil.mock';

/** El cliente del journey (documento ficticio) */
export const CLIENTE_ESTRATEGIA = {
  id: CLIENTE.id,
  nombre: CLIENTE.nombre,
  tipoDocumento: 'CC',
  numeroDocumento: '111111111',
} as const;
