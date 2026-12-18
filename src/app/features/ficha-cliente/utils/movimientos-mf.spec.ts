import { MOVIMIENTOS_MF } from '../data/movimientos-mf.mock';
import {
  columnasVisibles,
  deTipo,
  filtrarMovMf,
  filtrosActivos,
  filtrosIniciales,
  FiltrosMovMf,
  paginasVisibles,
  textoCopiar,
} from './movimientos-mf';

const SIN_ORDEN = { col: null, dir: 1 } as const;
const con = (cambios: Partial<FiltrosMovMf>): FiltrosMovMf => ({ ...filtrosIniciales(), ...cambios });

describe('Movimientos de Multifund', () => {
  it('trae los 56 movimientos del prototipo con sus conteos por tipo', () => {
    expect(MOVIMIENTOS_MF.length).toBe(56);
    expect(deTipo(MOVIMIENTOS_MF, 'aportes').length).toBe(18);
    expect(deTipo(MOVIMIENTOS_MF, 'vigentes').length).toBe(12);
    expect(deTipo(MOVIMIENTOS_MF, 'retiros').length).toBe(5);
    expect(deTipo(MOVIMIENTOS_MF, 'transferencias').length).toBe(15);
  });

  it('cambia las columnas según el tipo', () => {
    expect(columnasVisibles(filtrosIniciales()).map((c) => c.titulo)).toEqual(['Tipo', 'Fecha efectiva', 'Valor bruto', 'Valor neto']);
    expect(columnasVisibles(con({ tipo: 'aportes' })).length).toBe(11);
    expect(columnasVisibles(con({ tipo: 'transferencias' })).map((c) => c.id)).toContain('origen');
  });

  it('filtra por periodo y por tipo de aporte', () => {
    const mes = filtrarMovMf(MOVIMIENTOS_MF, con({ periodo: '1' }), SIN_ORDEN);
    expect(mes.map((m) => m.fecha)).toEqual(['05/11/2026']);
    const certificados = filtrarMovMf(MOVIMIENTOS_MF, con({ tipo: 'aportes', opc: new Set(['cert', 'exento', 'noexento', 'conting', 'noconting']) }), SIN_ORDEN);
    expect(certificados.every((m) => m.cert)).toBe(true);
  });

  it('ordena por valor bruto en los dos sentidos', () => {
    const asc = filtrarMovMf(MOVIMIENTOS_MF, filtrosIniciales(), { col: 'bruto', dir: 1 });
    expect(asc[0].bruto).toBe(-1200000);
    const desc = filtrarMovMf(MOVIMIENTOS_MF, filtrosIniciales(), { col: 'bruto', dir: -1 });
    expect(desc[0].bruto).toBe(8500000);
  });

  it('cuenta los filtros activos', () => {
    expect(filtrosActivos(filtrosIniciales())).toBe(0);
    expect(filtrosActivos(con({ tipo: 'retiros', periodo: '12' }))).toBe(2);
  });

  it('pagina con puntos suspensivos', () => {
    expect(paginasVisibles(1, 6)).toEqual([1, 2, null, 6]);
    expect(paginasVisibles(4, 6)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('copia con tabulaciones y marca los aportes vigentes', () => {
    const f = filtrosIniciales();
    const s = textoCopiar('100000063061', 'todos', columnasVisibles(f), MOVIMIENTOS_MF.slice(0, 1));
    expect(s).toBe('Movimientos del contrato #100000063061\n\nTipo\tFecha efectiva\tValor bruto\tValor neto\nAporte (vigente)\t05/11/2026\t$500.000\t$500.000');
  });
});
