import { describe, expect, it } from 'vitest';
import { CLIENTES, EVOLUCION, TOTAL_CLIENTES } from '@features/mis-clientes/data/mis-clientes.mock';
import { AUM_SEGMENTO, NUEVOS_MES, PERDIDOS_MES, TOP_CLIENTES } from '@features/mis-clientes/data/resumen.mock';
import { BASE_CARTERA } from '@features/mis-clientes/utils/proyeccion';
import { aumMensual, cifraCorta, clientesMensual, pctTexto, valorComparado, variacionPct } from '@features/mis-clientes/utils/resumen';

const suma = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

describe('Resumen de Mis clientes · datos', () => {
  it('nuevos y perdidos por mes suman lo de Evolución de clientes', () => {
    const anio = (a: string) => EVOLUCION.find((e) => e.anio === a)!;
    expect(suma(NUEVOS_MES[2025])).toBe(anio('2025').nuevos);
    expect(suma(PERDIDOS_MES[2025])).toBe(anio('2025').perdidos);
    expect(suma(NUEVOS_MES[2026])).toBe(anio('2026').nuevos);
    expect(suma(PERDIDOS_MES[2026])).toBe(anio('2026').perdidos);
  });

  it('el AUM por segmento suma el saldo de la cartera', () => {
    expect(suma(AUM_SEGMENTO.map((s) => s.saldo))).toBe(BASE_CARTERA.saldo);
  });

  it('el top 10 va de mayor a menor y usa el saldo de los clientes de la tabla', () => {
    const saldos = TOP_CLIENTES.map((c) => c.saldo);
    expect(saldos).toEqual([...saldos].sort((a, b) => b - a));
    for (const c of CLIENTES.filter((x) => TOP_CLIENTES.some((t) => t.nombre === x.nombre))) {
      expect(TOP_CLIENTES.find((t) => t.nombre === c.nombre)!.saldo).toBe(c.saldo);
    }
  });
});

describe('Resumen de Mis clientes · cálculos', () => {
  it('el AUM de diciembre 2026 es el saldo de hoy', () => {
    const aum = aumMensual();
    expect(aum[2025]).toHaveLength(12);
    expect(aum[2026][11]).toBe(BASE_CARTERA.saldo);
  });

  it('los clientes de diciembre 2026 son el total de la cartera y cada mes cuadra con nuevos − perdidos', () => {
    const c = clientesMensual();
    expect(c[2026][11]).toBe(TOTAL_CLIENTES);
    expect(c[2026][11] - c[2026][10]).toBe(NUEVOS_MES[2026][11] - PERDIDOS_MES[2026][11]);
    expect(c[2026][0] - c[2025][11]).toBe(NUEVOS_MES[2026][0] - PERDIDOS_MES[2026][0]);
  });

  it('compara con el mes anterior (enero mira diciembre del año pasado) o con el mismo mes de 2025', () => {
    const s = { 2025: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 2026: [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24] };
    expect(valorComparado(s, 5, 'anterior')).toBe(17);
    expect(valorComparado(s, 0, 'anterior')).toBe(12);
    expect(valorComparado(s, 5, 'anio')).toBe(6);
  });

  it('formatea variaciones y cifras', () => {
    expect(variacionPct(110, 100)).toBeCloseTo(10);
    expect(pctTexto(0.34)).toBe('+0,34%');
    expect(pctTexto(0.044)).toBe('+0,04%');
    expect(pctTexto(3.21)).toBe('+3,2%');
    expect(pctTexto(-10.8)).toBe('−11%');
    expect(pctTexto(5)).toBe('+5%');
    expect(pctTexto(0)).toBe('0%');
    expect(pctTexto(10.2)).toBe('+10%');
    expect(pctTexto(-20)).toBe('−20%');
    expect(cifraCorta(1.2e12)).toBe('$ 1,2 billones');
    expect(cifraCorta(10e9)).toBe('$ 10 mil M');
    expect(cifraCorta(1.21e12)).toBe('$ 1,21 billones');
    expect(cifraCorta(9.6e9)).toBe('$ 9,6 mil M');
    expect(cifraCorta(11.8e9)).toBe('$ 11,8 mil M');
    expect(cifraCorta(8.4e8)).toBe('$ 840 M');
  });
});
