import { FichaGuardada } from '../interfaces/contigo';
import { CATALOGO } from './catalogo.mock';
import { CONTRATOS_ESTRATEGIA } from './contratos-estrategia.mock';
import { CORTE_FICHAS, CORTE_MES_ANTERIOR, fichasFicticias } from './fichas.mock';

/** Las clases de activo que reconoce el análisis de la ficha (ficha técnica e informe mensual) */
const CLASES = new Set([
  'Deuda Pública',
  'Deuda Privada',
  'Rf. Internacional',
  'Rv. Internacional',
  'Acciones Colombia',
  'Alternativos',
  'Liquidez',
  'Derivados',
  'Renta Fija Local',
  'Renta Fija Internacional',
  'Acciones Local',
  'Acciones Internacional',
]);

const todas = (): FichaGuardada[] => {
  const r = fichasFicticias(CATALOGO.map((p) => p.id));
  if (r.estado !== 'ok') throw new Error('fichas');
  return r.datos.fichas;
};

describe('fichasFicticias', () => {
  it('es determinista', () => {
    expect(fichasFicticias(['SKTEMP', 'SKDIN2'])).toEqual(fichasFicticias(['SKTEMP', 'SKDIN2']));
  });

  it('el bitcoin y lo que no está en el catálogo quedan sin ficha; vuelve el id como se pidió', () => {
    const r = fichasFicticias(['skausa', 'SKABIT', 'NOEXISTE']);
    expect(r.estado === 'ok' && r.datos.sinFicha).toEqual(['SKABIT', 'NOEXISTE']);
    expect(r.estado === 'ok' && r.datos.fichas.map((f) => f.portafolio)).toEqual(['skausa']);
  });

  it('las clases suman 100 y tienen nombres que reconoce el análisis', () => {
    for (const f of todas()) {
      const suma = f.ficha.clases.reduce((t, c) => t + c.pct, 0);
      expect(suma, f.portafolio).toBeCloseTo(100, 1);
      for (const c of f.ficha.clases) expect(CLASES.has(c.nombre), c.nombre).toBe(true);
      expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect([CORTE_FICHAS, CORTE_MES_ANTERIOR]).toContain(f.ficha.corte);
    }
  });

  it('unos solo tienen informe mensual (con moneda) y otros quedaron con el corte anterior', () => {
    const fichas = todas();
    const informes = fichas.filter((f) => f.tipoDocumento === 'informe_mensual');
    expect(informes.map((f) => f.portafolio).sort()).toEqual(['FCESLP', 'FPOBMOD', 'SKDIN2']);
    for (const f of informes) {
      expect(f.ficha.tipoDocumento).toBe('informe_mensual');
      expect(f.ficha.monedas?.reduce((t, m) => t + m.pct, 0)).toBeCloseTo(100, 1);
      expect(f.ficha.calificaciones).toEqual([]);
    }
    expect(fichas.filter((f) => f.ficha.corte === CORTE_MES_ANTERIOR).length).toBeGreaterThan(0);
    const obligatoria = fichas.find((f) => f.portafolio === 'FPOBMOD');
    expect(obligatoria?.ficha.notaRentabilidad).toContain('corte Septiembre 2026');
  });

  it('las principales inversiones dan una concentración en un emisor de más del 20 % para Óscar', () => {
    const fichas = new Map(todas().map((f) => [f.portafolio, f]));
    const normal = (e: string) =>
      e.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[.,]/g, '');
    const porEmisor = new Map<string, number>();
    let total = 0;
    for (const c of CONTRATOS_ESTRATEGIA.filter((x) => x.producto === 'MFUND'))
      for (const p of c.posiciones) {
        total += p.saldo;
        for (const r of fichas.get(p.fondo)?.ficha.principales ?? [])
          porEmisor.set(
            normal(r.emisor),
            (porEmisor.get(normal(r.emisor)) ?? 0) + (p.saldo * r.pct) / 100,
          );
      }
    const [emisor, valor] = [...porEmisor].sort((a, b) => b[1] - a[1])[0];
    expect(emisor).toBe('banco ejemplo uno sa');
    expect(valor / total).toBeGreaterThanOrEqual(0.2);
  });

  it('la rentabilidad sale de la serie: 5 años en null si el portafolio es más joven', () => {
    const cat = todas().find((f) => f.portafolio === 'SKTD6A');
    expect(cat?.ficha.rentabilidad.find((r) => r.periodo === '5a')?.portafolio).toBeNull();
    const usa = todas().find((f) => f.portafolio === 'SKAUSA');
    const vol = usa?.ficha.volatilidad.find((r) => r.periodo === '1a')?.portafolio ?? 0;
    expect(vol).toBeGreaterThan(10);
  });
});
