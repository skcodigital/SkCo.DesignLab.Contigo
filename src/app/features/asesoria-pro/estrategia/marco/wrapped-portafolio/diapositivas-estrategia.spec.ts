import { describe, expect, it } from 'vitest';
import type { ComposicionCliente } from '../../logica/portafolios/composicion-cliente';
import type { MetricasHistorico } from '../../logica/estrategia/historico';
import { diapositivasEstrategia } from './diapositivas-estrategia';
import { SIN_FICHA } from '../../logica/portafolios/composicion-cliente';

const comp = (partes: { id: string; pct: number }[]) =>
  ({ partes, negativas: [], portafolios: 2, conFicha: 2 }) as unknown as ComposicionCliente;
const met = (acumulada: number): MetricasHistorico =>
  ({ desde: '2023-01-31', hasta: '2025-12-31', acumulada, anual: null, volatilidad: 0.08, caida: null, anios: [] }) as unknown as MetricasHistorico;

describe('diapositivasEstrategia', () => {
  const base = {
    tituloHoy: 'Hoy',
    titulo: 'Autogestión',
    compHoy: comp([{ id: SIN_FICHA, pct: 0.6 }]),
    compPropuesta: comp([{ id: SIN_FICHA, pct: 0.3 }]),
    mov: {
      filas: [
        { id: 'A', hoy: 100, despues: 50, cambio: -50, pctHoy: 100, pctDespues: 50 },
        { id: 'B', hoy: 0, despues: 50, cambio: 50, pctHoy: 0, pctDespues: 50 },
      ],
      total: 100,
      sale: 50,
      entra: 50,
    },
    nombres: (id: string) => `Portafolio ${id}`,
    pesosHoy: { A: 100 },
    pesosNueva: { A: 50, B: 50 },
    serieHoy: [{ fecha: '2023-01-31', valor: 100 }, { fecha: '2025-12-31', valor: 110 }],
    seriePropuesta: [{ fecha: '2023-01-31', valor: 100 }, { fecha: '2025-12-31', valor: 115 }],
    metricasHoy: met(0.1),
    metricasPropuesta: met(0.15),
    lectura: {
      estado: 'no-coincide',
      banda: { perfil: 'moderado', etiqueta: 'Moderado', desde: 0.03, hasta: 0.085 },
      perfil: 'conservador',
      fuente: 'contratos',
      direccion: 'mas',
    } as const,
    alertar: true,
    periodo: 'en los últimos 3 años',
    camino: 'autogestion' as const,
  };

  it('arma portada, composición, movimientos, comportamiento y cierre', () => {
    const d = diapositivasEstrategia(base);
    expect(d.map((x) => x.id)).toEqual(['inicio', 'composicion', 'movimientos', 'comportamiento', 'volatilidad', 'cierre']);
    const portada = d[0].grafica;
    expect(portada?.tipo).toBe('donas');
    expect(portada?.tipo === 'donas' && portada.leyenda.map((l) => [l.a, l.b])).toEqual([[100, 50], [0, 50]]);
    const mov = d[2].grafica;
    expect(mov?.tipo === 'barras' && mov.barras.map((b) => b.direccion)).toEqual(['sale', 'entra']);
    expect(d[3].cifra).toBe('+5 %');
    expect(d[3].nota).toContain('no garantizan');
    expect(d[4].alerta).toContain('no corresponde a su perfil');
    expect(d[5].texto).toContain('sólo ejecución');
    expect(d[5].nota).toContain('Decreto 1239 de 2024');
  });

  it('en Invested no alerta y el cierre habla de la Recomendación Profesional', () => {
    const d = diapositivasEstrategia({ ...base, alertar: false, camino: 'invested' });
    expect(d.find((x) => x.id === 'volatilidad')?.alerta).toBeUndefined();
    expect(d.at(-1)?.texto).toContain('Recomendación Profesional');
  });

  it('sin simulación ni movimientos no muestra esas diapositivas', () => {
    const d = diapositivasEstrategia({ ...base, mov: null, metricasHoy: null, serieHoy: [] });
    expect(d.map((x) => x.id)).not.toContain('movimientos');
    expect(d[0].grafica?.tipo).toBe('donas');
    expect(d.map((x) => x.id)).not.toContain('comportamiento');
  });
});
