// Los casos de ComoLeFue.test.tsx de Wealth Navigator, sobre la lógica pura de «Cómo le fue» y del detalle del
// portafolio (sin la plantilla)
import type { AlternativasEstrategia, MetricasEstrategia } from '../../interfaces/estrategia';
import {
  celdasComoLeFue,
  fondoDeFila,
  PERIODOS,
  tituloComoLeFue,
  totalComoLeFue,
  ventanaComoLeFue,
} from './como-le-fue';
import type { FilaDesempeno } from './desempeno';
import {
  desempenoDetalle,
  etiquetaLoTiene,
  fondoDelCatalogo,
  lineaDelCliente,
  PESTANAS_DETALLE,
  periodoInicial,
  subtituloDetalle,
} from './detalle-fondo';
import { minigrafica } from './minigrafica';

// Datos ficticios
const serie = (a: number, b: number) => [
  { fecha: '2026-01-02', valor: a },
  { fecha: '2026-06-30', valor: (a + b) / 2 },
  { fecha: '2026-11-30', valor: b },
];
const FILAS: FilaDesempeno[] = [
  {
    id: 'A',
    nombre: 'Portafolio Alfa',
    producto: 'MFUND',
    contratos: ['1'],
    saldo: 300,
    aportes: 10,
    retiros: null,
    ganancia: 5,
    tirPct: 7.5,
    tirPendiente: false,
    serie: serie(100, 110),
    variacion: 0.1,
  },
  {
    id: 'B',
    nombre: 'Portafolio Beta',
    producto: 'MFUND',
    contratos: ['1', '2'],
    saldo: 100,
    aportes: 0,
    retiros: 0,
    ganancia: -2,
    tirPct: null,
    tirPendiente: true,
    serie: serie(100, 95),
    variacion: -0.05,
  },
];
const CATALOGO: AlternativasEstrategia = {
  fondos: {
    estado: 'ok',
    datos: [
      {
        id: 'A',
        nombre: 'Portafolio Alfa',
        clasificacion: 'FPV - Abiertos',
        perfil: 'Conservador',
        ultimoValor: null,
      },
    ],
  },
  mezclas: { estado: 'ok', datos: [] },
  pesosAl: '2026-11-30',
};
const metricas = (periodo: MetricasEstrategia['periodo']) => ({
  estado: 'ok' as const,
  datos: {
    periodo,
    fechaCorte: '2026-11-30',
    activos: [
      {
        tipoActivo: 'portafolio_skandia' as const,
        idReferencia: 'A',
        nombre: null,
        retorno: 6,
        tea: 7.25,
        volatilidad: 3.5,
        ratioRetornoRiesgo: 2.07,
      },
    ],
    noEncontrados: [],
  },
});

describe('Cómo le fue: periodos de Monitor, minigráfica y detalle del portafolio', () => {
  it('el título dice el periodo elegido', () => {
    expect(tituloComoLeFue('12m')).toBe('Desempeño de los portafolios de tu cliente en los últimos 12 meses');
    expect(PERIODOS.find((p) => p.corta === '3 m')?.id).toBe('3m');
    expect(tituloComoLeFue('3m')).toBe('Desempeño de los portafolios de tu cliente en los últimos 3 meses');
    expect(PERIODOS.find((p) => p.corta === 'Inicio')?.id).toBe('inicio');
    expect(tituloComoLeFue('inicio')).toBe('Desempeño de los portafolios de tu cliente desde el inicio');
    expect(ventanaComoLeFue('12m', { desde: '2025-11-30', hasta: '2026-11-30' })?.texto).toBe(
      '12 meses',
    );
  });

  it('cada portafolio con su minigráfica y su variación; la TIR consolidada que no llega dice que se calcula', () => {
    const total = totalComoLeFue(FILAS);
    const [a, b] = FILAS.map((f) => celdasComoLeFue(f, '12m', total));
    expect(a!.etiquetaMinigrafica).toMatch(/Valor de la unidad en los últimos 12 meses: \+10/);
    expect(b!.etiquetaMinigrafica).toMatch(/: -5/);
    expect(minigrafica(FILAS[1]!.serie)?.baja).toBe(true);
    expect(minigrafica(FILAS[0]!.serie)?.baja).toBe(false);
    expect(b!.tir).toBe('Calculando…');
    // Lo que no llegó no es cero
    expect(a!.retiros).toBe('—');
  });

  it('al tocar un portafolio se abre su detalle en el mismo periodo, con lo que tiene el cliente', () => {
    const f = fondoDeFila(FILAS[0]!, '6m', totalComoLeFue(FILAS));
    expect(etiquetaLoTiene(f.delCliente)).toBe('Lo tiene hoy');
    expect(subtituloDetalle(fondoDelCatalogo(CATALOGO, f.id), f.producto)).toMatch(
      /FPV - Abiertos · perfil conservador/,
    );
    // «NA» es sin perfil: no se escribe
    const sinPerfil = { ...fondoDelCatalogo(CATALOGO, f.id)!, clasificacion: 'Sin clasificación', perfil: 'NA' };
    expect(subtituloDetalle(sinPerfil, null)).toBe('Sin clasificación');
    const periodo = periodoInicial(f);
    expect(periodo).toBe('6m');
    const d = desempenoDetalle({
      id: f.id,
      periodo,
      hoy: '2026-11-30',
      series: { estado: 'ok', datos: { A: serie(1000, 1100) } },
      metricas: metricas(periodo),
    });
    expect(d.kpis.find((k) => k.e === 'TEA')?.v).toBe('7,25 %');
    expect(lineaDelCliente(f.delCliente!).prefijoTir).toMatch(/su TIR en los últimos 6 meses/);
    expect(PESTANAS_DETALLE.map((p) => p.etiqueta)).toContain('En qué invierte');
  });
});

describe('Cómo le fue · periodo personalizado', () => {
  it('el título y el chip dicen el rango de fechas', () => {
    const p = 'rango:2024-01-01:2025-06-30' as const;
    expect(tituloComoLeFue(p)).toContain('del ');
    expect(tituloComoLeFue(p)).toContain('2024');
    expect(ventanaComoLeFue(p, { desde: '2024-01-01', hasta: '2025-06-30' })?.texto).toBe('Personalizado');
  });
});
