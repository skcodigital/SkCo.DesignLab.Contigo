import type { FichaTecnica, Participacion } from '../../interfaces/ficha-tecnica';
import { analizarFicha } from './analisis-ficha';
import {
  composicionCliente,
  familiasDe,
  ordenPortafolios,
  OTROS_PORTAFOLIOS,
  repartoDe,
  SIN_FICHA,
  type ContratoComposicion,
  type FichaAnalizada,
} from './composicion-cliente';
import { INFORME_OBLIGATORIO } from './fichas.fixture';

function ficha(
  clases: Participacion[],
  calificaciones: Participacion[] = [],
  sectores: Participacion[] = [],
): FichaTecnica {
  return {
    nombre: null,
    corte: '2026-10-31',
    inicioOperaciones: null,
    vencimiento: null,
    valorMillones: null,
    participes: null,
    plazoPermanencia: null,
    calificacion: null,
    objetivo: null,
    estrategia: null,
    horizonte: null,
    indiceReferencia: null,
    costos: {
      comisionPct: null,
      remuneracionPct: null,
      gastosPct: null,
      totalesPct: null,
      ejemplo: null,
    },
    rentabilidad: [],
    volatilidad: [],
    clases,
    calificaciones,
    sectores,
    principales: [],
    avisos: [],
  };
}

const analizada = (f: FichaTecnica, corte = '2026-10-31'): FichaAnalizada => ({
  corte,
  analisis: analizarFicha(f),
});

const RF = analizada(
  ficha(
    [
      { nombre: 'Deuda Pública', pct: 60 },
      { nombre: 'Deuda Privada', pct: 40 },
    ],
    [
      { nombre: 'Nación', pct: 60 },
      { nombre: 'AAA', pct: 40 },
    ],
    [
      { nombre: 'Gobierno Local', pct: 60 },
      { nombre: 'Financiero Local', pct: 40 },
    ],
  ),
);
const ACCIONES_EXT = analizada(
  ficha(
    [
      { nombre: 'RV Internacional', pct: 99 },
      { nombre: 'Derivados', pct: 1 },
    ],
    [{ nombre: 'Sin calificación', pct: 100 }],
    [{ nombre: 'Fondo Internacional', pct: 100 }],
  ),
  '2026-09-30',
);
/** Una ficha sin la tabla de calificaciones ni de sectores */
const SOLO_CLASES = analizada(ficha([{ nombre: 'Acciones', pct: 100 }]));

const FICHAS = new Map([
  ['RF', RF],
  ['EXT', ACCIONES_EXT],
  ['SOLO', SOLO_CLASES],
]);

const CONTRATOS: ContratoComposicion[] = [
  {
    numero: '1',
    nombre: 'Pensión',
    portafolios: [
      { id: 'RF', saldo: 600 },
      { id: 'EXT', saldo: 400 },
    ],
  },
  {
    numero: '2',
    nombre: 'Inversión',
    portafolios: [
      { id: 'RF', saldo: 1000 },
      { id: 'BTC', saldo: 500 },
      { id: 'CERO', saldo: 0 },
      { id: 'NULO', saldo: null },
    ],
  },
];

describe('composicionCliente', () => {
  it('reparte el saldo de cada portafolio según su ficha y suma por contrato y en total', () => {
    const c = composicionCliente(CONTRATOS, FICHAS, 'clase');
    expect(c.total).toBe(2500);
    const valor = (id: string) => c.partes.find((p) => p.id === id)?.valor;
    expect(valor('rf-publica')).toBeCloseTo((600 + 1000) * 0.6);
    expect(valor('rf-privada')).toBeCloseTo((600 + 1000) * 0.4);
    expect(valor('rv-internacional')).toBeCloseTo(400 * 0.99);
    // Los derivados van con «otras clases»
    expect(valor('otros')).toBeCloseTo(4);
    // El portafolio sin ficha no se reparte
    expect(valor(SIN_FICHA)).toBe(500);
    expect(c.partes.at(-1)?.id).toBe(SIN_FICHA);
    expect(c.partes.reduce((t, p) => t + p.pct, 0)).toBeCloseTo(1);
    expect(c.contratos.map((x) => x.total)).toEqual([1000, 1500]);
    expect(c.contratos[0]!.partes.find((p) => p.id === 'rf-publica')?.pct).toBeCloseTo(0.36);
    // Cobertura: los portafolios con saldo y los que tienen ficha
    expect([c.portafolios, c.conFicha]).toEqual([3, 2]);
    expect(c.sinDato).toEqual({ valor: 500, soloSinFicha: true });
    expect(c.cortes).toEqual({ desde: '2026-09-30', hasta: '2026-10-31' });
  });

  it('las partes van de la más grande a la más pequeña, también en cada contrato', () => {
    const c = composicionCliente(CONTRATOS, FICHAS, 'clase');
    const sinSinFicha = c.partes.filter((p) => p.id !== SIN_FICHA).map((p) => p.valor);
    expect(sinSinFicha).toEqual([...sinSinFicha].sort((a, b) => b - a));
    const orden = c.partes.map((p) => p.id);
    for (const x of c.contratos) {
      const ids = x.partes.map((p) => p.id);
      expect(ids).toEqual(orden.filter((id) => ids.includes(id)));
    }
  });

  it('las clases agrupadas juntan toda la renta fija y toda la renta variable', () => {
    const c = composicionCliente(CONTRATOS, FICHAS, 'familia');
    const valor = (id: string) => c.partes.find((p) => p.id === id)?.valor;
    expect(valor('renta-fija')).toBeCloseTo(1600);
    expect(valor('renta-variable')).toBeCloseTo(400 * 0.99);
    expect(c.partes.map((p) => p.nombre)).toContain('Renta fija');
    expect(c.partes[0]?.id).toBe('renta-fija');
    expect(familiasDe(c)).toEqual(familiasDe(composicionCliente(CONTRATOS, FICHAS, 'clase')));
  });

  it('el centro de la torta dice todas las clases agrupadas y lo que no se reparte, y suman 100 %', () => {
    // Validación con asesores (diciembre de 2026): «69 % renta fija, 25 % renta variable» no decía el resto
    const f = familiasDe(composicionCliente(CONTRATOS, FICHAS, 'clase'))!;
    expect(f.map((x) => [x.id, x.nombre])).toEqual([
      ['renta-fija', 'renta fija'],
      ['renta-variable', 'renta variable'],
      ['otros', 'derivados y otras'],
      [SIN_FICHA, 'sin ficha'],
    ]);
    expect(f[0]!.pct).toBeCloseTo(1600 / 2500);
    expect(f[1]!.pct).toBeCloseTo(396 / 2500);
    expect(f.at(-1)!.pct).toBeCloseTo(500 / 2500);
    expect(f.reduce((t, x) => t + x.pct, 0)).toBeCloseTo(1);
    expect(familiasDe(composicionCliente(CONTRATOS, FICHAS, 'zona'))).toBeNull();
  });

  it('una familia neta negativa va con su signo para que la suma cierre', () => {
    const CORTO = analizada(
      ficha([
        { nombre: 'Deuda Pública', pct: 80 },
        { nombre: 'Liquidez', pct: 25 },
        { nombre: 'Derivados', pct: -5 },
      ]),
    );
    const c = composicionCliente(
      [{ numero: '1', nombre: 'A', portafolios: [{ id: 'CORTO', saldo: 1000 }] }],
      new Map([['CORTO', CORTO]]),
      'familia',
    );
    const f = familiasDe(c)!;
    expect(f.map((x) => x.id)).toEqual(['renta-fija', 'liquidez', 'otros']);
    expect(f.at(-1)!.pct).toBeCloseTo(-0.05);
    expect(f.reduce((t, x) => t + x.pct, 0)).toBeCloseTo(1);
  });

  it('calidad y zona: una ficha sin esa tabla queda aparte, no se adivina', () => {
    const contratos: ContratoComposicion[] = [
      {
        numero: '1',
        nombre: 'A',
        portafolios: [
          { id: 'RF', saldo: 100 },
          { id: 'SOLO', saldo: 100 },
        ],
      },
    ];
    for (const dim of ['calidad', 'zona'] as const) {
      const c = composicionCliente(contratos, FICHAS, dim);
      expect(c.sinDato).toEqual({ valor: 100, soloSinFicha: false });
      // Todos tienen ficha: lo que falta es el dato
      expect(c.partes.find((p) => p.id === SIN_FICHA)).toMatchObject({
        valor: 100,
        nombre: `Ficha técnica no reporta ${dim === 'zona' ? 'la zona' : 'la calificación crediticia'}`,
      });
    }
    const zona = composicionCliente(contratos, FICHAS, 'zona');
    expect(zona.partes.find((p) => p.id === 'local')?.valor).toBeCloseTo(100);
    const calidad = composicionCliente(contratos, FICHAS, 'calidad');
    expect(calidad.partes.find((p) => p.id === 'soberano')?.valor).toBeCloseTo(60);
  });

  it('si lo que falta viene de un informe mensual, dice qué no reporta', () => {
    const contratos: ContratoComposicion[] = [
      { numero: '1', nombre: 'A', portafolios: [{ id: 'RF', saldo: 100 }, { id: 'SOLO', saldo: 100 }] },
    ];
    const conInforme = new Map([...FICHAS].map(([id, f]) => [id, id === 'SOLO' ? { ...f, informe: true } : f]));
    expect(composicionCliente(contratos, conInforme, 'calidad').partes.find((p) => p.id === SIN_FICHA)?.nombre).toBe(
      'Informe mensual no reporta la calificación crediticia',
    );
    expect(composicionCliente(contratos, conInforme, 'zona').partes.find((p) => p.id === SIN_FICHA)?.nombre).toBe(
      'Informe mensual no reporta la zona',
    );
  });

  it('las partes netas negativas no entran a la torta y se dicen aparte', () => {
    const apalancado = analizada(
      ficha([
        { nombre: 'Acciones', pct: 105 },
        { nombre: 'Liquidez', pct: -5 },
      ]),
    );
    const c = composicionCliente(
      [{ numero: '1', nombre: 'A', portafolios: [{ id: 'X', saldo: 1000 }] }],
      new Map([['X', apalancado]]),
      'clase',
    );
    expect(c.partes.map((p) => [p.id, p.valor])).toEqual([['rv-local', 1050]]);
    expect(c.negativas.map((p) => [p.id, p.valor])).toEqual([['liquidez', -50]]);
  });

  it('sin saldo no hay nada que repartir', () => {
    const c = composicionCliente(
      [{ numero: '1', nombre: 'A', portafolios: [{ id: 'RF', saldo: 0 }] }],
      FICHAS,
      'clase',
    );
    expect(c).toMatchObject({ total: 0, partes: [], portafolios: 0, cortes: null });
  });
});

describe('repartoDe', () => {
  it('usa los grupos de la ficha y junta derivados con otras clases', () => {
    expect(repartoDe(ACCIONES_EXT.analisis, 'clase')).toEqual([
      { id: 'rv-internacional', pct: 99 },
      { id: 'otros', pct: 1 },
    ]);
    expect(repartoDe(SOLO_CLASES.analisis, 'calidad')).toBeNull();
    expect(repartoDe(SOLO_CLASES.analisis, 'zona')).toBeNull();
  });
});

describe('con un portafolio leído de su informe mensual', () => {
  const OBLIG: FichaAnalizada = {
    corte: '2026-10-31',
    analisis: analizarFicha(INFORME_OBLIGATORIO),
    informe: true,
  };
  const fichas = new Map([
    ['RF', RF],
    ['OBLIG', OBLIG],
  ]);
  const contratos: ContratoComposicion[] = [
    {
      numero: '1',
      nombre: 'A',
      portafolios: [
        { id: 'RF', saldo: 1000 },
        { id: 'OBLIG', saldo: 1000 },
      ],
    },
  ];

  it('la renta fija local del informe es su propio grupo, con rayas de deuda pública y privada', () => {
    const c = composicionCliente(contratos, fichas, 'clase');
    const local = c.partes.find((p) => p.id === 'rf-local');
    expect(local?.valor).toBeCloseTo((1000 * 32.13) / 98.88, 6);
    expect(local?.rayas).toEqual(['var(--clase-rf-publica)', 'var(--clase-rf-privada)']);
    expect(c.partes.find((p) => p.id === 'rf-publica')?.valor).toBeCloseTo(600);
    expect(c.conInforme).toBe(1);
    expect(c.conFicha).toBe(2);
  });

  it('moneda: solo la trae el informe; el saldo de la ficha técnica queda sin el dato', () => {
    const c = composicionCliente(contratos, fichas, 'moneda');
    // De la parte más grande a la más pequeña; lo que no se reparte, al final
    expect(c.partes.map((p) => p.id)).toEqual(['cop', 'usd', 'otras', 'eur', SIN_FICHA]);
    expect(c.partes.find((p) => p.id === 'cop')?.valor).toBeCloseTo((1000 * 54.39) / 99.94, 6);
    expect(c.partes.find((p) => p.id === SIN_FICHA)).toMatchObject({
      valor: 1000,
      nombre: 'Ficha técnica no reporta la moneda',
    });
  });

  it('zona del informe por el nombre de la clase; alternativos y liquidez no la dicen', () => {
    expect(OBLIG.analisis.zonaSegun).toBe('clase');
    const c = composicionCliente(
      [{ numero: '1', nombre: 'A', portafolios: [{ id: 'OBLIG', saldo: 98.88 }] }],
      fichas,
      'zona',
    );
    expect(c.partes.map((p) => [p.id, Number(p.valor.toFixed(2))])).toEqual([
      ['local', 44.2],
      ['internacional', 32.12],
      ['sin-dato', 22.56],
    ]);
  });
});

describe('lote 2: por portafolio y bitcoin aparte', () => {
  it('por portafolio cada uno es una parte con todo su saldo, tenga ficha o no', () => {
    const c = composicionCliente(CONTRATOS, new Map(), 'portafolio');
    expect(c.total).toBe(2500);
    expect(c.partes.map((p) => [p.id, p.valor])).toEqual([
      ['RF', 1600],
      ['BTC', 500],
      ['EXT', 400],
    ]);
    expect(c.sinDato.valor).toBe(0);
    expect(c.partes.some((p) => p.id === SIN_FICHA)).toBe(false);
    expect(familiasDe(c)).toBeNull();
    // Cada contrato con sus portafolios, en el orden del total
    expect(c.contratos[1]!.partes.map((p) => p.id)).toEqual(['RF', 'BTC']);
  });

  it('los seis primeros del cliente llevan color; los demás van juntos y se nombran', () => {
    const portafolios = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((id, i) => ({
      id,
      saldo: 800 - i * 100,
      nombre: `Portafolio ${id}`,
    }));
    const c = composicionCliente(
      [{ numero: '1', nombre: 'Uno', portafolios }],
      new Map(),
      'portafolio',
      ordenPortafolios({ '1': portafolios.map((p) => ({ id: p.id, saldoFinal: p.saldo })) }),
    );
    const otros = c.partes.find((p) => p.id === OTROS_PORTAFOLIOS)!;
    expect(otros.valor).toBe(200 + 100);
    expect(otros.incluye?.map((x) => x.nombre)).toEqual(['Portafolio G', 'Portafolio H']);
    expect(c.partes.find((p) => p.id === 'A')).toMatchObject({
      nombre: 'Portafolio A',
      color: 'var(--portafolio-1)',
    });
    expect(new Set(c.partes.map((p) => p.color)).size).toBe(7);
  });

  it('el color de un portafolio no cambia al elegir menos contratos', () => {
    const todos = {
      '1': [
        { id: 'A', saldoFinal: 900 },
        { id: 'B', saldoFinal: 100 },
      ],
      '2': [{ id: 'C', saldoFinal: 500 }],
    };
    const orden = ordenPortafolios(todos);
    expect(orden).toEqual(['A', 'C', 'B']);
    const soloDos = composicionCliente(
      [{ numero: '2', nombre: 'Dos', portafolios: [{ id: 'C', saldo: 500 }] }],
      new Map(),
      'portafolio',
      orden,
    );
    expect(soloDos.partes[0]).toMatchObject({ id: 'C', color: 'var(--portafolio-2)' });
  });

  it('bitcoin va aparte de los alternativos, también en las clases agrupadas y en el centro de la torta', () => {
    const btc = analizada(
      ficha([
        { nombre: 'Bitcoin', pct: 95 },
        { nombre: 'Liquidez', pct: 5 },
      ]),
    );
    const fichas = new Map([...FICHAS, ['BTC', btc] as const]);
    const clase = composicionCliente(CONTRATOS, fichas, 'clase');
    expect(clase.partes.find((p) => p.id === 'cripto')?.valor).toBeCloseTo(475);
    expect(clase.partes.find((p) => p.id === 'cripto')?.rayas).toBeDefined();
    const familia = composicionCliente(CONTRATOS, fichas, 'familia');
    expect(familia.partes.find((p) => p.id === 'cripto')?.nombre).toBe('Bitcoin y cripto');
    expect(familia.partes.find((p) => p.id === 'alternativos')).toBeUndefined();
    expect(familiasDe(clase)?.find((f) => f.id === 'cripto')?.nombre).toBe('bitcoin y cripto');
    // Un fondo de bitcoin se lee como alternativo en su perfil
    expect(btc.analisis.perfil).toBe('Alternativo');
  });
});
