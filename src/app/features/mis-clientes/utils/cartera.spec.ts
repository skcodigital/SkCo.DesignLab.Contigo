import { CLIENTES, CLIENTES_SEGMENTO, EDADES, OPORTUNIDADES, PRODUCTOS_POR_CLIENTE, SALDO_ACTUAL, TOTAL_CLIENTES } from '../data/mis-clientes.mock';
import { BASE_CARTERA } from './proyeccion';
import { avisoCumple, celular, diasParaCumple, edad, fechaCorta, fechaVinculacion, filtrarClientes, milMillones, pesos, porcentaje, portafolios, serieSaldo, tieneMfund, variacion } from './cartera';

describe('Mis clientes · cartera', () => {
  const todos = { texto: '', oportunidad: null, segmento: 'Todos' as const };

  it('sin filtros muestra toda la página', () => {
    expect(filtrarClientes(CLIENTES, todos).length).toBe(CLIENTES.length);
  });

  it('filtra por perfil de riesgo y por tener MFund («Más filtros»)', () => {
    const cons = filtrarClientes(CLIENTES, { ...todos, riesgos: new Set(['Conservador'] as const) });
    expect(cons.length).toBeGreaterThan(0);
    expect(cons.every((c) => c.perfilRiesgo === 'Conservador')).toBe(true);
    const sin = filtrarClientes(CLIENTES, { ...todos, mfund: new Set(['no'] as const) });
    expect(sin.every((c) => !tieneMfund(c))).toBe(true);
    const ambos = filtrarClientes(CLIENTES, { ...todos, mfund: new Set(['si', 'no'] as const), riesgos: new Set() });
    expect(ambos.length).toBe(CLIENTES.length);
  });

  it('filtra por oportunidad y segmento a la vez', () => {
    const r = filtrarClientes(CLIENTES, { ...todos, oportunidad: 'ret', segmento: 'Finanzas Personales' });
    expect(r.map((c) => c.nombre)).toEqual(['Natalia Cárdenas Ruiz', 'Mauricio Pinzón Vélez']);
  });

  it('busca por nombre sin tildes ni mayúsculas, y por cédula', () => {
    expect(filtrarClientes(CLIENTES, { ...todos, texto: 'MEJIA' })[0]?.nombre).toBe('Carolina Mejía Torres');
    expect(filtrarClientes(CLIENTES, { ...todos, texto: '4064' })[0]?.nombre).toBe('Jorge Iván Duque');
    expect(filtrarClientes(CLIENTES, { ...todos, texto: '19.374.064' })[0]?.nombre).toBe('Jorge Iván Duque');
    expect(filtrarClientes(CLIENTES, { ...todos, texto: 'hanna.garcia@' })[0]?.nombre).toBe('Hanna García Lozano');
    expect(filtrarClientes(CLIENTES, { ...todos, texto: '315 782' })[0]?.nombre).toBe('Andrés Felipe Rojas');
    expect(celular('3001234518')).toBe('300 123 4518');
    expect(filtrarClientes(CLIENTES, { ...todos, texto: 'zzz' })).toEqual([]);
  });

  it('formatea pesos y miles de millones', () => {
    expect(pesos(1840250000)).toBe('$ 1.840.250.000');
    expect(milMillones(1.21e12)).toBe('$ 1.210 mil M');
  });

  it('la serie de saldo termina en el saldo actual y tiene los puntos del rango', () => {
    const s = serieSaldo('6M', SALDO_ACTUAL);
    expect(s.length).toBe(60);
    expect(Math.round(s[59])).toBe(SALDO_ACTUAL);
    expect(serieSaldo('1M', SALDO_ACTUAL).length).toBe(22);
    expect(Number.isFinite(variacion(s))).toBe(true);
    expect(variacion([100])).toBe(0);
  });

  it('calcula edad, días para el cumpleaños y su aviso', () => {
    const hoy = new Date(2026, 11, 2); // 2 dic 2026
    expect(fechaCorta('1984-12-05')).toBe('5 dic 1984');
    expect(edad('1984-12-05', hoy)).toBe(41);
    expect(edad('1984-12-02', hoy)).toBe(42);
    expect(diasParaCumple('1984-12-05', hoy)).toBe(3);
    expect(diasParaCumple('1990-12-02', hoy)).toBe(0);
    expect(diasParaCumple('1990-12-01', hoy)).toBe(364);
    expect(diasParaCumple('1990-01-01', hoy)).toBe(30);
    expect(diasParaCumple('2000-02-29', new Date(2027, 1, 20))).toBe(8);
    expect([0, 1, 3, 30, 31].map(avisoCumple)).toEqual(['Cumple hoy', 'Cumple mañana', 'Cumple en 3 días', 'Cumple en 30 días', '']);
  });

  it('los contratos de cada cliente suman su saldo total', () => {
    for (const c of CLIENTES) {
      expect(c.productos.reduce((t, p) => t + p.saldo, 0)).toBe(c.saldo);
      expect(c.productos.length).toBeGreaterThan(0);
    }
  });

  it('las gráficas de la cartera cuadran con el total y con las oportunidades', () => {
    const suma = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
    expect(suma(PRODUCTOS_POR_CLIENTE)).toBe(TOTAL_CLIENTES);
    expect(suma(EDADES.map((e) => e.clientes))).toBe(TOTAL_CLIENTES);
    expect(suma(CLIENTES_SEGMENTO.map((e) => e.clientes))).toBe(TOTAL_CLIENTES);
    const unProducto = OPORTUNIDADES.find((o) => o.id === 'cross')?.clientes;
    expect(unProducto).toBe(PRODUCTOS_POR_CLIENTE[0]);
    expect(BASE_CARTERA.clientesUnProducto).toBe(PRODUCTOS_POR_CLIENTE[0]);
  });

  it('sabe si el cliente tiene MFund y los portafolios de sus contratos', () => {
    const por = (cc: string) => CLIENTES.find((c) => c.cc === cc)!;
    expect(tieneMfund(por('52413185'))).toBe(true);
    expect(portafolios(por('52413185'))).toEqual(['Strategist']);
    expect(portafolios(por('19374064'))).toEqual(['Strategist', 'Especial']);
    expect(tieneMfund(por('1001278502'))).toBe(false);
    expect(portafolios(por('1001278502'))).toEqual([]);
    for (const c of CLIENTES) {
      for (const p of c.productos) expect(Boolean(p.portafolio)).toBe(p.nombre === 'Multifund');
    }
  });

  it('la fecha de vinculación es la del contrato más antiguo, como AAAA/MM/DD', () => {
    const laura = CLIENTES.find((c) => c.cc === '52413185')!;
    expect(fechaVinculacion(laura)).toBe('2004/08/02');
  });

  it('la TIR se muestra con coma decimal y signo menos; sin MFund, raya', () => {
    expect(porcentaje(9.84)).toBe('9,84 %');
    expect(porcentaje(-1.24)).toBe('−1,24 %');
    expect(porcentaje(undefined)).toBe('—');
  });

  it('solo los clientes con MFund tienen TIR consolidada', () => {
    for (const c of CLIENTES) expect(c.tirMfund !== undefined).toBe(tieneMfund(c));
  });
});
