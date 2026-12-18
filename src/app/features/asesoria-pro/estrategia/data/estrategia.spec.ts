import { CLIENTE } from '../../data/conversaciones.mock';
import { alternativasFicticias } from './alternativas.mock';
import { HOY_ESTRATEGIA, ULTIMO_DIA_HABIL } from './calendario';
import { CLIENTE_ESTRATEGIA } from './index';
import { comparablesFicticios, compararFicticio } from './mercado.mock';
import { metricasFicticias } from './metricas.mock';
import { perfilFicticio } from './perfil.mock';

describe('alternativasFicticias', () => {
  const a = alternativasFicticias();
  const fondos = a.fondos.estado === 'ok' ? a.fondos.datos : [];
  const mezclas = a.mezclas.estado === 'ok' ? a.mezclas.datos : [];

  it('trae el catálogo de portafolios Skandia, con su clasificación, y las seis mezclas Invested', () => {
    expect(fondos.length).toBeGreaterThanOrEqual(20);
    // Viene todo el catálogo; qué se puede agregar lo decide la regla (principales.ts)
    expect(fondos.find((f) => f.id === 'FPOBMOD')?.clasificacion).toBe('Pensiones obligatorias');
    expect(mezclas.map((m) => m.nombre)).toEqual([
      'Invested Cauta',
      'Invested Discreta',
      'Invested Paciente',
      'Invested Dinámica',
      'Invested Decidida',
      'Invested Audaz',
    ]);
  });

  it('los pesos de cada mezcla suman 100 y son portafolios de la lista', () => {
    const ids = new Set(fondos.map((f) => f.id));
    for (const m of mezclas) {
      const pesos = m.pesos.estado === 'ok' ? m.pesos.datos : [];
      expect(
        pesos.reduce((t, p) => t + p.pct, 0),
        m.nombre,
      ).toBeCloseTo(100, 6);
      for (const p of pesos) expect(ids.has(p.id ?? ''), `${m.nombre} ${p.nombre}`).toBe(true);
    }
  });
});

describe('perfilFicticio', () => {
  it('trae el perfil por contrato y las recomendaciones vigentes, una de hoy', () => {
    const p = perfilFicticio();
    // 4 voluntarios y la obligatoria: las cesantías son de otro asesor
    expect(p.contratos.estado === 'ok' && p.contratos.datos.length).toBe(5);
    const rps = p.recomendaciones.estado === 'ok' ? p.recomendaciones.datos : [];
    expect(rps[0]).toMatchObject({ fecha: HOY_ESTRATEGIA, estado: 'Finalizada' });
    expect(rps.every((r) => (r.fecha ?? '') <= HOY_ESTRATEGIA)).toBe(true);
    expect(p.ultima.estado === 'ok' && p.ultima.datos).toMatchObject({
      perfil: 'Observador',
      mezclaAsignada: 'PACIENTE',
    });
  });
});

describe('metricasFicticias', () => {
  it('calcula las métricas al último día hábil y separa lo que no está en Monitor', () => {
    const m = metricasFicticias('12m', [
      { tipoActivo: 'portafolio_skandia', idReferencia: 'SKAUSA' },
      { tipoActivo: 'mezcla', idReferencia: '3' },
      { tipoActivo: 'portafolio_skandia', idReferencia: 'FPOBMOD' },
    ]);
    expect(m.fechaCorte).toBe(ULTIMO_DIA_HABIL);
    expect(m.activos.map((x) => x.nombre)).toEqual(['FPV Acciones USA', 'Invested Paciente']);
    expect(m.activos[0].retorno).toBe(-5.4);
    expect(m.activos[1].volatilidad ?? 0).toBeLessThan(m.activos[0].volatilidad ?? 0);
    expect(m.noEncontrados).toEqual([
      { tipoActivo: 'portafolio_skandia', idReferencia: 'FPOBMOD' },
    ]);
  });
});

describe('comparables', () => {
  it('los mercados traen los códigos de la barra de Monitor y su último dato', () => {
    const c = comparablesFicticios();
    const mercados = c.mercados.estado === 'ok' ? c.mercados.datos : [];
    const codigo = (id: string) =>
      id
        .replace(/^mer:/i, '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
    const conocidos = ['COLCAP', 'NASDAQ', 'SP500', 'DXY', 'TRM', 'WTI', 'US10Y', 'DTF'];
    for (const k of conocidos)
      expect(
        mercados.some((m) => codigo(m.id).startsWith(k)),
        k,
      ).toBe(true);
    expect(mercados.find((m) => m.id === 'mer:SP500')?.ultimo?.valor).toBe(6248.17);
    expect(mercados.find((m) => m.id === 'mer:COLCAP')?.ultimo?.valor).toBe(1712.44);
  });

  it('la serie termina en el último día hábil; el petróleo solo trae la variación por periodo', () => {
    const trm = compararFicticio('ind:US$', '2026-11-01', '2026-11-15');
    expect(trm.estado === 'ok' && trm.datos.puntos.at(-1)).toEqual({
      fecha: ULTIMO_DIA_HABIL,
      valor: 4012.35,
    });
    const wti = compararFicticio('mer:WTI', '2025-01-01', '2026-11-15');
    expect(wti.estado === 'ok' && wti.datos.puntos).toEqual([]);
    expect(wti.estado === 'ok' && wti.datos.periodos?.map((p) => p.dias)).toEqual([
      30, 90, 180, 365,
    ]);
    const cdt = compararFicticio('cdt:360', '2026-11-13', '2026-11-13');
    expect(cdt.estado === 'ok' && cdt.datos.puntos[0].valor).toBe(10.13);
    expect(compararFicticio('ind:NADA', '2026-01-01', '2026-11-15').estado).toBe('sin-datos');
  });
});

describe('cliente', () => {
  it('es Óscar, con documento ficticio', () => {
    expect(CLIENTE_ESTRATEGIA).toMatchObject({
      nombre: CLIENTE.nombre,
      numeroDocumento: '111111111',
    });
  });
});
