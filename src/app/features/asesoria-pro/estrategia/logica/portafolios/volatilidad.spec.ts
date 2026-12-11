import {
  perfilDeclarado,
  perfilDeVolatilidad,
  serieConjunta,
  volatilidadAnual,
  volatilidadCliente,
  type SerieContratoSaldo,
} from './volatilidad';

const fecha = (i: number) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);

/** Una serie diaria que sube y baja en zigzag con la amplitud dada */
const zigzag = (n: number, amplitud: number, saldo: number | null = 1_000) =>
  Array.from({ length: n }, (_, i) => ({
    fecha: fecha(i),
    indice: 100 * (i % 2 ? 1 + amplitud : 1),
    saldo,
  }));

describe('volatilidad anual', () => {
  it('una serie que no se mueve no tiene volatilidad; una más movida tiene más', () => {
    const quieta = Array.from({ length: 20 }, (_, i) => ({ fecha: fecha(i), valor: 100 }));
    expect(volatilidadAnual(quieta)).toBe(0);
    const poco = volatilidadAnual(
      zigzag(20, 0.001).map((p) => ({ fecha: p.fecha, valor: p.indice })),
    );
    const mucho = volatilidadAnual(
      zigzag(20, 0.01).map((p) => ({ fecha: p.fecha, valor: p.indice })),
    );
    expect(poco).not.toBeNull();
    expect(mucho!).toBeGreaterThan(poco!);
  });

  it('con menos de 10 rendimientos no se calcula', () => {
    expect(
      volatilidadAnual(zigzag(10, 0.01).map((p) => ({ fecha: p.fecha, valor: p.indice }))),
    ).toBeNull();
  });
});

describe('perfiles', () => {
  it('las bandas provisionales: hasta 3 % conservador, hasta 8,5 % moderado y luego agresivo', () => {
    expect(perfilDeVolatilidad(0.02).perfil).toBe('conservador');
    expect(perfilDeVolatilidad(0.03).perfil).toBe('moderado');
    expect(perfilDeVolatilidad(0.084).perfil).toBe('moderado');
    expect(perfilDeVolatilidad(0.2).perfil).toBe('agresivo');
  });

  it('el perfil declarado se reconoce como lo escriba Contigo; lo desconocido no genera alerta', () => {
    expect(perfilDeclarado(' MODERADO ')).toBe('moderado');
    expect(perfilDeclarado('Conservador')).toBe('conservador');
    expect(perfilDeclarado('MAYOR RIESGO')).toBe('agresivo');
    expect(perfilDeclarado('Agresivo')).toBe('agresivo');
    expect(perfilDeclarado('BALANCEADO')).toBeNull();
    expect(perfilDeclarado(null)).toBeNull();
  });
});

describe('todos los contratos juntos', () => {
  it('dos contratos que se mueven al revés se compensan: juntos se mueven menos que cada uno', () => {
    const a: SerieContratoSaldo = { numero: '1', puntos: zigzag(30, 0.01) };
    const b: SerieContratoSaldo = {
      numero: '2',
      puntos: Array.from({ length: 30 }, (_, i) => ({
        fecha: fecha(i),
        indice: 100 * (i % 2 ? 1 : 1.01),
        saldo: 1_000,
      })),
    };
    const v = volatilidadCliente([a, b], (n) => (n === '1' ? 'CONSERVADOR' : 'AGRESIVO'));
    expect(v.total).not.toBeNull();
    expect(v.total!.volatilidad).toBeLessThan(v.contratos[0]!.volatilidad!);
    expect(v.total!.sinDiversificar!).toBeGreaterThan(v.total!.volatilidad);
    // El zigzag de 1 % diario es agresivo: no coincide con el conservador declarado
    expect(v.contratos[0]).toMatchObject({ perfilDeclarado: 'conservador', coincide: false });
    expect(v.contratos[1]).toMatchObject({ perfilDeclarado: 'agresivo', coincide: true });
  });

  it('sin el saldo diario de un contrato no se reparte por partes iguales: no hay total', () => {
    const a: SerieContratoSaldo = { numero: '1', puntos: zigzag(30, 0.01) };
    const b: SerieContratoSaldo = { numero: '2', puntos: zigzag(30, 0.01, null) };
    expect(serieConjunta([a, b])).toBeNull();
    expect(volatilidadCliente([a, b], () => null).total).toBeNull();
  });

  it('con un solo contrato no hay total; un día sin dato de un contrato lo cuenta quieto', () => {
    expect(
      volatilidadCliente([{ numero: '1', puntos: zigzag(30, 0.01) }], () => null).total,
    ).toBeNull();
    const a: SerieContratoSaldo = {
      numero: '1',
      puntos: [
        { fecha: fecha(0), indice: 100, saldo: 100 },
        { fecha: fecha(2), indice: 110, saldo: 110 },
      ],
    };
    const b: SerieContratoSaldo = {
      numero: '2',
      puntos: [
        { fecha: fecha(0), indice: 100, saldo: 100 },
        { fecha: fecha(1), indice: 100, saldo: 100 },
        { fecha: fecha(2), indice: 100, saldo: 100 },
      ],
    };
    const s = serieConjunta([a, b])!;
    expect(s.map((x) => x.fecha)).toEqual([fecha(0), fecha(1), fecha(2)]);
    expect(s[1]!.valor).toBeCloseTo(100, 10);
    expect(s[2]!.valor).toBeCloseTo(105, 10);
  });
});
