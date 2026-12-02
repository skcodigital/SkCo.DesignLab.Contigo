import { CONTRATOS, contratoPorId } from '../data/contratos.mock';
import { nuevaConversacion } from '../data/conversaciones.mock';
import { EstadoConversacion } from '../interfaces/conversacion';
import { AporteSimulado, EstadoSimulacion, SimulacionOficial } from '../interfaces/simulacion';
import { calc, estadoOficialDe, ordenFichas, pedidosSimulacion, retiro } from './calculos';
import {
  claveSimulacion,
  fuenteCifras,
  lineaFuente,
  lineaPorCumplir,
  porCumplir,
  registroCifras,
  respuestaSimulacion,
  textoPlazo,
  textoRegistro,
} from './simulacion';

const st = (cambios: Partial<EstadoConversacion> = {}): EstadoConversacion => ({
  ...nuevaConversacion(), monto: 150000000, motivo: 'liquidez', ...cambios,
});
const ahorro = contratoPorId('ahorro');
const pension = contratoPorId('pension');

/** Las simulaciones de Skandia de los contratos que cubren `monto`, ya respondidas. */
function respondidas(monto: number): Record<string, EstadoSimulacion> {
  return Object.fromEntries(pedidosSimulacion(st({ monto })).map((p) => [p.clave, respuestaSimulacion(p.contrato, p.valor)]));
}

/** Cifras de la simulación ficticia de un contrato (falla si no responde). */
function datosDe(id: string, monto: number): SimulacionOficial {
  const e = respuestaSimulacion(contratoPorId(id), monto);
  if (e.estado !== 'ok') throw new Error(`La simulación de ${id} no respondió`);
  return e.datos;
}

const aporte = (cambios: Partial<AporteSimulado>): AporteSimulado => ({
  fecha: '2017-03-15', capital: 1000000, rendimientos: 500000, retencion: 35000, contingente: 75000, comision: 0,
  faltaBeneficio: { meses: 114, dias: 3 }, faltaPermanencia: null, ...cambios,
});
const sim = (aportes: AporteSimulado[]): SimulacionOficial => ({
  contrato: 'x', valor: 1, fechaEfectiva: '2026-11-17', capital: 0, rendimientos: 0, contingente: 0, retencion: 0,
  comision: 0, totalCargos: 0, totalDebito: 0, aportes,
});

describe('simulación de Skandia · texto del plazo', () => {
  it('meses y días como los dice la tabla, o «Cumplido»', () => {
    expect(textoPlazo({ meses: 114, dias: 3 })).toBe('114 meses y 3 días');
    expect(textoPlazo({ meses: 1, dias: 1 })).toBe('1 mes y 1 día');
    expect(textoPlazo({ meses: 6, dias: 0 })).toBe('6 meses');
    expect(textoPlazo({ meses: 0, dias: 26 })).toBe('26 días');
    expect(textoPlazo({ meses: 0, dias: 0 })).toBe('Cumplido');
  });
});

describe('simulación de Skandia · aportes por cumplir', () => {
  it('destaca los que cumplen el beneficio o la permanencia en 6 meses o menos, del más pronto al último', () => {
    const o = sim([
      aporte({ fecha: '2016-03-15', faltaBeneficio: { meses: 0, dias: 0 } }),
      aporte({ fecha: '2017-03-15', faltaBeneficio: { meses: 3, dias: 26 } }),
      aporte({ fecha: '2017-05-01', faltaBeneficio: { meses: 6, dias: 0 } }),
      aporte({ fecha: '2017-05-20', faltaBeneficio: { meses: 6, dias: 1 } }),
      aporte({ fecha: '2024-03-15', faltaBeneficio: { meses: 87, dias: 26 }, faltaPermanencia: { meses: 0, dias: 20 } }),
    ]);
    const x = porCumplir(o);
    expect(x.map((p) => [p.aporte.fecha, p.tipo])).toEqual([
      ['2024-03-15', 'permanencia'],
      ['2017-03-15', 'beneficio'],
      ['2017-05-01', 'beneficio'],
    ]);
    expect(porCumplir(o, 3).length).toBe(1);
  });

  it('una línea por aporte, con la retención contingente del aporte en el beneficio', () => {
    const [b, p] = porCumplir(
      sim([
        aporte({ fecha: '2017-03-15', faltaBeneficio: { meses: 3, dias: 26 }, contingente: 718431 }),
        aporte({ fecha: '2024-03-15', faltaBeneficio: { meses: 87, dias: 26 }, faltaPermanencia: { meses: 4, dias: 2 } }),
      ]),
    );
    expect(lineaPorCumplir(b)).toBe(
      'Al aporte del 15 mar 2017 le faltan 3 meses y 26 días para el beneficio tributario. Retención contingente de este aporte en el retiro: $718.431.',
    );
    expect(lineaPorCumplir(p)).toBe(
      'Al aporte del 15 mar 2024 le faltan 4 meses y 2 días para la permanencia de capital más seguro.',
    );
  });
});

describe('simulación de Skandia · línea de la fuente', () => {
  const k = calc(ahorro, 150000000, false);

  it('con la simulación, cargando, si no respondió o sin línea si no aplica', () => {
    const o = datosDe('ahorro', 150000000);
    expect(lineaFuente(fuenteCifras({ ...k, oficial: o }, { estado: 'ok', datos: o }))).toBe(
      'Simulación de Skandia · fecha efectiva 17 nov 2026',
    );
    expect(lineaFuente(fuenteCifras(k, { estado: 'cargando' }))).toBe('Simulando con Skandia…');
    expect(lineaFuente(fuenteCifras(k, { estado: 'error' }))).toBe('Estimado: la simulación de Skandia no respondió');
    expect(lineaFuente(fuenteCifras(k, null))).toBeNull();
  });

  it('con condición especial no hay línea: no se pide ni se usa la simulación', () => {
    const oficiales = respondidas(150000000);
    const vivienda = st({ motivo: 'vivienda', oficiales });
    expect(pedidosSimulacion(vivienda)).toEqual([]);
    expect(estadoOficialDe(vivienda, ahorro)).toBeNull();
    const k2 = retiro(vivienda, ahorro);
    expect(k2.oficial).toBeUndefined();
    expect(lineaFuente(fuenteCifras(k2, estadoOficialDe(vivienda, ahorro)))).toBeNull();
  });
});

describe('simulación de Skandia · cifras', () => {
  it('cuadra al peso: recibe = monto, lo que sale = recibe + cargos = capital + rendimientos', () => {
    for (const monto of [150000000, 10000000, 1234567]) {
      for (const [clave, e] of Object.entries(respondidas(monto))) {
        if (e.estado !== 'ok') continue;
        const o = e.datos;
        expect(o.valor, clave).toBe(monto);
        expect(o.totalCargos).toBe(o.contingente + o.retencion + o.comision);
        expect(o.totalDebito).toBe(o.valor + o.totalCargos);
        expect(o.capital + o.rendimientos).toBe(o.totalDebito);
        const suma = (f: (a: AporteSimulado) => number): number => o.aportes.reduce((s, a) => s + f(a), 0);
        expect(suma((a) => a.capital)).toBe(o.capital);
        expect(suma((a) => a.contingente + a.retencion)).toBe(o.contingente + o.retencion);
        // Los aportes que ya cumplieron el beneficio salen sin retenciones
        o.aportes.filter((a) => a.faltaBeneficio?.meses === 0 && a.faltaBeneficio.dias === 0).forEach((a) => {
          expect(a.contingente + a.retencion).toBe(0);
        });
      }
    }
  });

  it('el retiro por lo que necesita toma sus cifras y suma el 4×1000 estimado; el total sigue estimado', () => {
    const s = st({ oficiales: respondidas(150000000) });
    const k = retiro(s, ahorro);
    const o = k.oficial as SimulacionOficial;
    expect(o).toBeDefined();
    expect(k.R).toBe(150000000);
    expect(k.g).toBe(600000);
    expect(k.com).toBe(o.comision);
    expect(k.com).toBeGreaterThan(0);
    // Valor total del retiro = recibe + cargos + 4×1000 estimado
    expect(k.D).toBe(k.R + k.rcA + k.rrA + k.com + k.g);
    expect(k.D).toBe(o.totalDebito + k.g);
    expect(retiro(s, ahorro, true).oficial).toBeUndefined();
    // Por otro monto no hay simulación: queda el estimado
    expect(retiro({ ...s, monto: 100000000 }, ahorro).oficial).toBeUndefined();
  });

  it('registra las cifras del retiro con su fuente', () => {
    const k = retiro(st({ oficiales: respondidas(150000000) }), ahorro);
    const r = registroCifras(k);
    expect(r).toMatchObject({ fuente: 'skandia', fechaEfectiva: '2026-11-17', recibe: 150000000, gmf: 600000, total: k.D });
    expect(r.total).toBe(r.recibe + r.contingente + r.retencion + r.comision + r.gmf);
    expect(textoRegistro(r)).toBe('Simulación de Skandia, fecha efectiva 17 nov 2026');
    expect(textoRegistro(registroCifras(retiro(st(), ahorro)))).toBe('Estimado');
    expect(textoRegistro(null)).toBe('Estimado');
  });
});

describe('simulación de Skandia · pedidos y fichas', () => {
  it('se pide una por contrato que cubre lo que necesita, una sola vez', () => {
    expect(pedidosSimulacion(st()).map((p) => p.contrato.id)).toEqual(['ahorro', 'pension']);
    expect(pedidosSimulacion(st({ monto: 10000000 })).map((p) => p.contrato.id).sort()).toEqual(
      ['ahorro', 'cuarto', 'finca', 'pension'],
    );
    const pedida = st({ oficiales: { [claveSimulacion('ahorro', 150000000)]: { estado: 'cargando' } } });
    expect(pedidosSimulacion(pedida).map((p) => p.contrato.id)).toEqual(['pension']);
  });

  it('mientras alguna carga, el orden es el del estimado; al terminar, el de las cifras oficiales', () => {
    const oficiales = respondidas(150000000);
    const cargando = { ...oficiales, [claveSimulacion('pension', 150000000)]: { estado: 'cargando' } as const };
    const enCarga = ordenFichas(st({ oficiales: cargando }));
    expect(enCarga.map((f) => f.c.id)).toEqual(ordenFichas(st()).map((f) => f.c.id));
    expect(enCarga.find((f) => f.c.id === 'pension')?.estado).toEqual({ estado: 'cargando' });
    const listas = ordenFichas(st({ oficiales }));
    const cubren = listas.filter((f) => f.k.cubre);
    expect(cubren.every((f) => f.k.oficial)).toBe(true);
    expect(cubren.map((f) => f.desc)).toEqual([...cubren.map((f) => f.desc)].sort((a, b) => a - b));
  });
});

describe('simulación de Skandia · datos ficticios', () => {
  it('cubren los casos: beneficio pronto, permanencia, comisión y una simulación que no responde', () => {
    expect(porCumplir(datosDe('ahorro', 10000000)).map((p) => p.tipo)).toEqual(['beneficio']);
    expect(pension.prod).toContain('Capital');
    expect(porCumplir(datosDe('pension', 10000000)).map((p) => p.tipo)).toEqual(['permanencia']);
    expect(datosDe('ahorro', 10000000).comision).toBeGreaterThan(0);
    expect(datosDe('pension', 10000000).comision).toBe(0);
    expect(datosDe('finca', 10000000).totalCargos).toBe(0);
    expect(respuestaSimulacion(contratoPorId('cuarto'), 10000000)).toEqual({ estado: 'error' });
    expect(CONTRATOS.every((c) => c.simulacion)).toBe(true);
  });
});
