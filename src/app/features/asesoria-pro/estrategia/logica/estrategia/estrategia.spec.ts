import { analizarFicha } from '../portafolios/analisis-ficha';
import type { FichaAnalizada } from '../portafolios/composicion-cliente';
import { FICHA_MIXTA, FICHA_PLAZO, INFORME_OBLIGATORIO } from '../portafolios/fichas.fixture';
import type { PerfilContrato, PosicionCliente } from '../../interfaces/estrategia';
import { clavesDe, UMBRALES_CLAVES } from './claves';
import { filasComparador, REF_CLIENTE, refMezcla, refPortafolio, tipoDeRef } from './comparador';
import { concentracionDe } from './concentracion';
import { esVoluntario, posicionesDe, saldosPorPortafolio } from './posiciones';
import { claveDeMezcla, perfilNormalizado, referenciaInvested } from './referencia-invested';
import { codigoDeComparable, relacionesMercado } from './relacion-mercado';
import {
  asignacionValida,
  combinar,
  diferencia,
  familias,
  monedaExtranjera,
  repartoDeMezcla,
  repartoDePortafolio,
} from './reparto';

const mixta = FICHA_MIXTA;
const plazo = FICHA_PLAZO;
const informe = INFORME_OBLIGATORIO;
const fichas = new Map<string, FichaAnalizada>([
  ['MIX', { corte: '2026-10-31', analisis: analizarFicha(mixta) }],
  ['RF', { corte: '2026-10-31', analisis: analizarFicha(plazo) }],
  ['OBLIG', { corte: '2026-10-31', analisis: analizarFicha(informe), informe: true }],
]);

const pos = (
  contrato: string,
  portafolio: string,
  saldo: number,
  producto = 'MFUND',
): PosicionCliente => ({
  contrato,
  nombreContrato: `Contrato ${contrato}`,
  producto,
  portafolio,
  nombre: `Portafolio ${portafolio}`,
  saldo,
  tirPct: null,
  aportes: null,
  retiros: null,
  ganancia: null,
});

describe('posiciones', () => {
  it('solo los portafolios con saldo, y por portafolio sumando contratos', () => {
    const p = posicionesDe(
      [
        { numero: '1', producto: 'MFUND', plan: null, saldo: 100, nombre: 'Mi ahorro' },
        { numero: '2', producto: 'FPOB', plan: null, saldo: 50, nombre: null },
      ],
      {
        '1': [
          {
            id: 'MIX',
            nombre: 'Mixto',
            producto: 'MFUND',
            serie: [],
            saldoInicial: 0,
            saldoFinal: 70,
            aportes: 0,
            retiros: 0,
            ganancia: 0,
            tirPct: 5,
            primeraCompra: null,
            fechaCorte: null,
          },
          {
            id: 'RF',
            nombre: 'Renta fija',
            producto: 'MFUND',
            serie: [],
            saldoInicial: 0,
            saldoFinal: 0,
            aportes: 0,
            retiros: 0,
            ganancia: 0,
            tirPct: null,
            primeraCompra: null,
            fechaCorte: null,
          },
        ],
        '2': [
          {
            id: 'MIX',
            nombre: 'Mixto',
            producto: 'FPOB',
            serie: [],
            saldoInicial: 0,
            saldoFinal: 30,
            aportes: 0,
            retiros: 0,
            ganancia: 0,
            tirPct: null,
            primeraCompra: null,
            fechaCorte: null,
          },
        ],
      },
    );
    expect(p.map((x) => [x.contrato, x.portafolio, x.saldo])).toEqual([
      ['1', 'MIX', 70],
      ['2', 'MIX', 30],
    ]);
    expect(p[1]!.nombreContrato).toBe('FPOB 2');
    expect(saldosPorPortafolio(p)).toEqual([{ id: 'MIX', nombre: 'Mixto', saldo: 100 }]);
    expect(esVoluntario('MFUND')).toBe(true);
    expect(esVoluntario('FICS')).toBe(true);
    expect(esVoluntario('FPOB')).toBe(false);
  });
});

describe('concentración', () => {
  it('el portafolio mayor, los tres mayores y el emisor sumando las fichas (al menos)', () => {
    const posiciones = [
      pos('1', 'MIX', 600),
      pos('1', 'RF', 200),
      pos('2', 'OBLIG', 150),
      pos('2', 'X', 50),
    ];
    const c = concentracionDe(
      posiciones,
      new Map([
        ['MIX', mixta.principales],
        ['RF', plazo.principales],
        ['OBLIG', informe.principales],
      ]),
    );
    expect(c.portafolios).toBe(4);
    expect(c.mayor).toEqual({ id: 'MIX', nombre: 'Portafolio MIX', pct: 0.6 });
    expect(c.tresMayores).toBeCloseTo(0.95);
    expect(c.sinEmisores).toBeCloseTo(0.05);
    expect(c.emisor?.pct).toBeGreaterThan(0);
  });

  it('sin saldo no hay nada que concentrar', () => {
    expect(concentracionDe([], new Map()).mayor).toBeNull();
  });
});

describe('referencia Invested', () => {
  const mezclas = [
    { id: '111', nombre: 'Invested Discreta' },
    { id: '411', nombre: 'Invested Cauta' },
    { id: '112', nombre: 'Invested Paciente' },
    { id: '113', nombre: 'Invested Dinámica' },
    { id: '213', nombre: 'Invested Decidida' },
    { id: '313', nombre: 'Invested Audaz' },
  ];
  const contrato = (perfil: string | null): PerfilContrato => ({
    numero: '1',
    producto: 'MFUND',
    plan: null,
    perfil,
    objetivo: null,
    horizonte: null,
    tolerancia: null,
    mezcla: null,
    invested: null,
  });

  it('normaliza los perfiles y las mezclas de las distintas fuentes', () => {
    expect(perfilNormalizado('MODERADO')).toBe('moderado');
    expect(perfilNormalizado('Prudente')).toBe('conservador');
    expect(perfilNormalizado('Arriesgado')).toBe('agresivo');
    expect(perfilNormalizado('otro')).toBeNull();
    expect(claveDeMezcla('Invested Dinámica')).toBe('DINAMICA');
  });

  it('con una Recomendación Profesional: su mezcla, preseleccionada y con su fecha', () => {
    const r = referenciaInvested({
      ultima: {
        id: 'x',
        folio: 'RP-1',
        fecha: '2026-09-09',
        estado: 'Finalizada',
        decisionCliente: 'Aceptada',
        perfil: 'Moderado',
        ruta: 'Normal',
        categoria: null,
        mezclaAsignada: 'PACIENTE',
        objetivo: null,
        plazo: null,
      },
      contratos: [contrato('AGRESIVO')],
      mezclas,
    });
    expect(r).toMatchObject({
      modo: 'recomendacion',
      mezclas: ['112'],
      preseleccionada: '112',
      fecha: '2026-09-09',
    });
  });

  it('sin recomendación: las dos del perfil, sin preseleccionar; perfiles distintos, las de cada uno', () => {
    expect(
      referenciaInvested({ ultima: null, contratos: [contrato('MODERADO')], mezclas }),
    ).toMatchObject({
      modo: 'perfil',
      mezclas: ['112', '113'],
      preseleccionada: null,
    });
    const varios = referenciaInvested({
      ultima: null,
      contratos: [contrato('Conservador'), contrato('Agresivo')],
      mezclas,
    });
    expect(varios.modo).toBe('varios-perfiles');
    expect(varios.mezclas.sort()).toEqual(['111', '213', '313', '411']);
    expect(referenciaInvested({ ultima: null, contratos: [contrato(null)], mezclas }).modo).toBe(
      'sin-perfil',
    );
  });
});

describe('reparto, mezcla y simulador', () => {
  it('un portafolio con ficha suma 100; sin ficha, todo sin el dato', () => {
    const r = repartoDePortafolio('MIX', fichas, 'clase');
    const suma = Object.values(r.partes).reduce((t, v) => t + v, 0) + r.sinDato;
    expect(suma).toBeCloseTo(100, 6);
    expect(repartoDePortafolio('NADA', fichas, 'clase')).toEqual({ partes: {}, sinDato: 100 });
  });

  it('una mezcla: los pesos por la ficha de cada portafolio; sin id ni ficha, sin el dato', () => {
    const r = repartoDeMezcla(
      [
        { id: 'MIX', nombre: 'Mixto', pct: 50 },
        { id: 'RF', nombre: 'Renta fija', pct: 30 },
        { id: null, nombre: 'Otro', pct: 20 },
      ],
      fichas,
      'clase',
    );
    expect(r.sinDato).toBeCloseTo(20, 6);
    expect(familias(r).rentaFija).toBeGreaterThan(30);
  });

  it('la moneda solo sale de los informes; combinar y comparar son determinísticos', () => {
    const moneda = repartoDePortafolio('OBLIG', fichas, 'moneda');
    expect(monedaExtranjera(moneda)).toBeCloseTo(((41.09 + 3.52 + 0.94) / 99.94) * 100, 6);
    expect(monedaExtranjera(repartoDePortafolio('MIX', fichas, 'moneda'))).toBeNull();
    const a = repartoDePortafolio('MIX', fichas, 'clase');
    const b = repartoDePortafolio('OBLIG', fichas, 'clase');
    const mitad = combinar([
      { reparto: a, pct: 50 },
      { reparto: b, pct: 50 },
    ]);
    expect(familias(mitad).rentaVariable).toBeCloseTo(
      (familias(a).rentaVariable + familias(b).rentaVariable) / 2,
      6,
    );
    const d = diferencia(a, mitad);
    expect(d['rf-local']).toBeGreaterThan(0);
    expect(asignacionValida([60, 40])).toBe(true);
    expect(asignacionValida([60, 30])).toBe(false);
    expect(asignacionValida([120, -20])).toBe(false);
  });
});

describe('comparador', () => {
  it('mismo periodo para todos, las condiciones de la ficha y sin métricas para el cliente', () => {
    const filas = filasComparador(
      [
        {
          ref: REF_CLIENTE,
          nombre: 'Hoy',
          etiqueta: null,
          clase: repartoDePortafolio('MIX', fichas, 'clase'),
          zona: repartoDePortafolio('MIX', fichas, 'zona'),
          moneda: repartoDePortafolio('MIX', fichas, 'moneda'),
          ficha: null,
        },
        {
          ref: refPortafolio('rf'),
          nombre: 'Renta fija',
          etiqueta: null,
          clase: repartoDePortafolio('RF', fichas, 'clase'),
          zona: repartoDePortafolio('RF', fichas, 'zona'),
          moneda: repartoDePortafolio('RF', fichas, 'moneda'),
          ficha: { ...plazo, corte: plazo.corte! },
        },
        {
          ref: refMezcla('112'),
          nombre: 'Paciente',
          etiqueta: 'Estrategia Invested de Skandia',
          clase: repartoDePortafolio('OBLIG', fichas, 'clase'),
          zona: repartoDePortafolio('OBLIG', fichas, 'zona'),
          moneda: repartoDePortafolio('OBLIG', fichas, 'moneda'),
          ficha: null,
        },
      ],
      {
        periodo: '12m',
        fechaCorte: '2026-10-31',
        activos: [
          {
            tipoActivo: 'portafolio_skandia',
            idReferencia: 'RF',
            nombre: null,
            retorno: 9,
            tea: 9.1,
            volatilidad: 1.2,
            ratioRetornoRiesgo: 7.5,
          },
        ],
        noEncontrados: [{ tipoActivo: 'mezcla', idReferencia: '112' }],
      },
    );
    expect(filas.map((f) => f.tipo)).toEqual(['cliente', 'portafolio', 'mezcla']);
    expect(filas[0]!.metricas).toBeNull();
    expect(filas[0]!.sinMetricas).toMatch(/TIR está en Composición y desempeño/);
    expect(filas[1]!.metricas?.tea).toBe(9.1);
    expect(filas[1]!.horizonte).toBe(plazo.horizonte);
    expect(filas[2]!.sinMetricas).toMatch(/no tiene métricas/);
    expect(filas[2]!.monedaExtranjera).not.toBeNull();
    expect(tipoDeRef('mezcla:1')).toBe('mezcla');
  });
});

describe('mercado relacionado', () => {
  it('reglas visibles de exposición a indicador, cada indicador una vez', () => {
    const r = relacionesMercado({
      rentaVariableInternacional: 29,
      accionesColombia: 12,
      rentaFijaLocal: 32,
      rentaFijaInternacional: 3,
      exterior: 32,
      monedaExtranjera: 45,
    });
    expect(r.map((x) => x.indicador)).toEqual(['TRM', 'DXY', 'DTF', 'SP500', 'NASDAQ', 'COLCAP']);
    expect(r.find((x) => x.indicador === 'TRM')?.razon).toMatch(/monedas distintas al peso/);
    expect(codigoDeComparable('mer:SP500')).toBe('SP500');
    expect(codigoDeComparable('mer:US10Y')).toBe('US10Y');
  });
});

describe('claves para la conversación', () => {
  it('hallazgos con fuente y fecha, la interpretación marcada y lo pendiente de confirmar', () => {
    const posiciones = [pos('1', 'MIX', 800), pos('1', 'OBLIG', 200)];
    const conc = concentracionDe(posiciones, new Map([['MIX', mixta.principales]]));
    const clase = combinar([
      { reparto: repartoDePortafolio('MIX', fichas, 'clase'), pct: 80 },
      { reparto: repartoDePortafolio('OBLIG', fichas, 'clase'), pct: 20 },
    ]);
    const claves = clavesDe({
      fechaSaldos: '2026-11-29',
      concentracion: conc,
      clase,
      zona: repartoDePortafolio('OBLIG', fichas, 'zona'),
      moneda: repartoDePortafolio('OBLIG', fichas, 'moneda'),
      cortes: { desde: '2026-10-31', hasta: '2026-10-31' },
      perfiles: ['conservador'],
      horizonte: 'Entre 3 y 5 años',
      referencia: [
        {
          nombre: 'Audaz',
          clase: repartoDePortafolio('OBLIG', fichas, 'clase'),
          fecha: '2026-11-30',
        },
      ],
      evaluadas: ['FPV Renta Fija'],
      confirmados: ['liquidez'],
    });
    const ids = claves.map((k) => k.id);
    expect(ids).toContain('concentracion-portafolio');
    expect(ids).toContain('moneda-extranjera');
    expect(ids).toContain('confirmar-perfil');
    expect(ids).toContain('confirmar-horizonte');
    expect(ids).not.toContain('confirmar-liquidez');
    expect(ids).toContain('alternativa-FPV Renta Fija');
    expect(claves.every((k) => k.fuente.length > 0)).toBe(true);
    expect(claves.find((k) => k.id === 'concentracion-portafolio')?.fecha).toBe('2026-11-29');
    // Ninguna clave es una recomendación
    expect(claves.every((k) => k.naturaleza === 'dato' || k.naturaleza === 'interpretacion')).toBe(
      true,
    );
    expect(UMBRALES_CLAVES.portafolioMayor).toBe(50);
  });

  it('sin saldo marcado no dice que el 100 % no tiene ficha; con saldo sin fichas, sí', () => {
    const base = {
      fechaSaldos: '2026-11-29',
      clase: { partes: {}, sinDato: 100 },
      zona: null,
      moneda: null,
      cortes: null,
      perfiles: [],
      horizonte: null,
      referencia: [],
      evaluadas: [],
      confirmados: [],
    };
    const sinSaldo = clavesDe({ ...base, concentracion: concentracionDe([], new Map()) });
    expect(sinSaldo.map((k) => k.id)).not.toContain('sin-dato');
    const conSaldo = clavesDe({
      ...base,
      concentracion: concentracionDe([pos('1', 'MIX', 800)], new Map()),
    });
    expect(conSaldo.find((k) => k.id === 'sin-dato')?.texto).toMatch(/^El 100 % del saldo/);
  });
});
