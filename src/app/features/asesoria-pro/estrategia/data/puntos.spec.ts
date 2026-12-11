import { CONTRATOS } from '../../data/contratos.mock';
import { PeriodoId } from '../interfaces/contigo';
import { ULTIMO_DIA_HABIL } from './calendario';
import { portafolioPorNombre } from './catalogo.mock';
import { CONTRATOS_ESTRATEGIA, contratosFicticios } from './contratos-estrategia.mock';
import { puntosFicticios } from './puntos';

const PERIODOS: PeriodoId[] = ['3m', '6m', 'ytd', '12m', '24m', 'inicio'];

const portafolios = (periodo: PeriodoId, contratos: string[]) => {
  const r = puntosFicticios(periodo, contratos);
  if (r.portafolios.estado !== 'ok') throw new Error(`${periodo} ${contratos.join(',')}`);
  return r.portafolios.datos;
};

describe('contratos de Óscar', () => {
  it('son los del acompañamiento al retirar, con su saldo, más la obligatoria y las cesantías', () => {
    const r = contratosFicticios();
    if (r.estado !== 'ok') throw new Error('contratos');
    for (const c of CONTRATOS) {
      const x = r.datos.find((d) => d.numero === c.num);
      expect(x?.producto).toBe('MFUND');
      expect(x?.saldo).toBe(c.saldo);
      expect(x?.programa).toBe(c.prod);
      expect(x?.perfil).toBeTruthy();
      expect(x?.desdeApertura?.ganancia).toBe(c.rendSaldo);
    }
    expect(r.datos.filter((d) => d.producto !== 'MFUND').map((d) => d.producto)).toEqual([
      'FPOB',
      'FCES',
    ]);
    // Suman los «Pensiones y Cesantías» de la ficha del cliente
    expect(
      r.datos.filter((d) => d.producto !== 'MFUND').reduce((t, d) => t + (d.saldo ?? 0), 0),
    ).toBe(293_743_152);
  });
});

describe('puntosFicticios', () => {
  it('es determinista', () => {
    expect(puntosFicticios('12m', ['100007012618'])).toEqual(
      puntosFicticios('12m', ['100007012618']),
    );
    const ahorro = portafolios('12m', ['100007012618']);
    expect(ahorro.map((p) => [p.id, p.saldoInicial, p.tirPct])).toEqual([
      ['OMACTE', 80_354_871, 13.28],
      ['SKAUSA', 37_999_766, 12.67],
      ['SKPRO2', 38_425_529, 10.98],
      ['SKTEMP', 27_356_982, 6.54],
    ]);
  });

  it('el saldo final de cada portafolio es el de los contratos del DesignLab en todos los periodos', () => {
    for (const periodo of PERIODOS)
      for (const c of CONTRATOS) {
        const datos = portafolios(periodo, [c.num]);
        for (const pt of c.port) {
          const id = portafolioPorNombre(pt.nombre)?.id;
          const p = datos.find((x) => x.id === id);
          expect(p?.saldoFinal, `${periodo} ${c.num} ${pt.nombre}`).toBe(pt.saldo);
          expect(p?.nombre).toBe(pt.nombre);
          expect(p?.fechaCorte).toBe(ULTIMO_DIA_HABIL);
        }
        const total = datos.reduce((t, p) => t + (p.saldoFinal ?? 0), 0);
        expect(Math.abs(total - c.saldo)).toBeLessThanOrEqual(1);
      }
  });

  it('cuadra saldo inicial, aportes, retiros y ganancia, con una TIR finita', () => {
    for (const periodo of PERIODOS)
      for (const c of CONTRATOS_ESTRATEGIA)
        for (const p of portafolios(periodo, [c.numero])) {
          const { saldoInicial, saldoFinal, aportes, retiros, ganancia } = p;
          expect((saldoFinal ?? 0) - (saldoInicial ?? 0) - (aportes ?? 0) + (retiros ?? 0)).toBe(
            ganancia,
          );
          expect(Number.isFinite(p.tirPct)).toBe(true);
          expect(p.serie.every((x) => (x.saldo ?? 0) >= 0)).toBe(true);
        }
  });

  it('con varios contratos consolida cada portafolio una sola vez', () => {
    const numeros = CONTRATOS.map((c) => c.num);
    const datos = portafolios('12m', numeros);
    const ids = datos.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    const saldos = new Map<string, number>();
    for (const c of CONTRATOS)
      for (const pt of c.port) {
        const id = portafolioPorNombre(pt.nombre)?.id ?? '';
        saldos.set(id, (saldos.get(id) ?? 0) + pt.saldo);
      }
    for (const p of datos) expect(p.saldoFinal).toBe(saldos.get(p.id));
    const sumaGanancia = numeros
      .flatMap((n) => portafolios('12m', [n]))
      .reduce((t, p) => t + (p.ganancia ?? 0), 0);
    expect(datos.reduce((t, p) => t + (p.ganancia ?? 0), 0)).toBe(sumaGanancia);
  });

  it('desde el inicio arranca en la primera compra; sin contratos conocidos, sin-datos', () => {
    const [p] = portafolios('inicio', ['100007845517']);
    expect(p.serie[0].fecha).toBe(p.primeraCompra);
    expect(puntosFicticios('12m', ['000']).portafolios.estado).toBe('sin-datos');
    expect(puntosFicticios('12m', []).portafolios.estado).toBe('sin-datos');
  });
});
