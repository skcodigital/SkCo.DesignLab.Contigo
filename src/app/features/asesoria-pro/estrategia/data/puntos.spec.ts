import { CONTRATOS } from '../../data/contratos.mock';
import { PeriodoId } from '../interfaces/contigo';
import { ULTIMO_DIA_HABIL } from './calendario';
import { portafolioPorNombre } from './catalogo.mock';
import { CONTRATOS_ESTRATEGIA, contratosFicticios } from './contratos-estrategia.mock';
import { puntosFicticios, repartir } from './puntos';

const PERIODOS: PeriodoId[] = ['3m', '6m', 'ytd', '12m', '24m', 'inicio'];

const portafolios = (periodo: PeriodoId, contratos: string[]) => {
  const r = puntosFicticios(periodo, contratos);
  if (r.portafolios.estado !== 'ok') throw new Error(`${periodo} ${contratos.join(',')}`);
  return r.portafolios.datos;
};

describe('contratos de Óscar', () => {
  it('son los del acompañamiento al retirar, con su saldo, más la obligatoria; las cesantías son de otro asesor y no llegan', () => {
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
    // Solo los productos del asesor: las cesantías (de otro asesor del cliente) no llegan
    expect(r.datos.filter((d) => d.producto !== 'MFUND').map((d) => d.producto)).toEqual(['FPOB']);
    expect(r.datos.some((d) => d.numero === '100003522907')).toBe(false);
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
      ['SKAUSA', 45_289_252, -5.35],
      ['SKPRO2', 38_425_540, 10.98],
      ['SKTEMP', 27_356_982, 6.54],
    ]);
  });

  it('los movimientos de cada portafolio suman sus aportes y retiros, con unidades al valor de ese día', () => {
    for (const periodo of PERIODOS)
      for (const c of CONTRATOS) {
        for (const p of portafolios(periodo, [c.num])) {
          const movs = p.movimientos ?? [];
          const suma = (t: string) =>
            movs.filter((m) => m.tipo === t).reduce((s, m) => s + m.monto, 0);
          expect(suma('aporte'), `${periodo} ${c.num} ${p.id}`).toBe(p.aportes);
          expect(suma('retiro'), `${periodo} ${c.num} ${p.id}`).toBe(p.retiros);
          expect(movs.map((m) => m.fecha)).toEqual(movs.map((m) => m.fecha).sort());
          for (const m of movs) {
            expect(m.contrato).toBe(c.num);
            expect(m.monto).toBeGreaterThan(0);
            expect(Math.abs(m.unidades! * m.valorUnidad! - m.monto)).toBeLessThan(
              m.monto * 1e-3 + 1,
            );
          }
        }
      }
  });

  it('un aporte del contrato se reparte entre sus portafolios sin perder ni sobrar un peso', () => {
    expect(repartir(1_000, [1, 1, 1])).toEqual([334, 333, 333]);
    expect(repartir(1_500_000, [93.5, 44, 43.8, 29.9]).reduce((a, b) => a + b, 0)).toBe(1_500_000);
    expect(repartir(-10, [1, 1, 1])).toEqual([-4, -3, -3]);
    expect(repartir(100, [0, 0])).toEqual([0, 0]);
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
