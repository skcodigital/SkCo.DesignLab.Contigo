import type { MovimientoPortafolio } from '../../interfaces/contigo';
import {
  detalleMovimiento,
  etiquetaMarca,
  marcasDe,
  movimientosDelDia,
  posicionBurbuja,
  radioToque,
  tamanoMarca,
  tiposPresentes,
  tituloBurbuja,
} from './marcas-movimiento';

const mov = (
  fecha: string,
  tipo: MovimientoPortafolio['tipo'],
  monto: number,
  contrato = '1',
  unidades: number | null = monto / 100,
): MovimientoPortafolio => ({
  fecha,
  tipo,
  monto,
  unidades,
  valorUnidad: unidades === null ? null : 100,
  contrato,
});

const filas = [
  { fecha: '2026-01-02', A: 100, B: 100 },
  { fecha: '2026-01-05', A: 101, B: 99 },
  { fecha: '2026-01-06', A: 102, B: undefined },
];

describe('marcas de aportes y retiros', () => {
  it('el tamaño sigue a Monitor: con flecha hasta 24 marcas (10 en el celular) y punto con más', () => {
    expect(tamanoMarca(5, false)).toEqual({ r: 6.5, conIcono: true });
    expect(tamanoMarca(24, false)).toEqual({ r: 6.5, conIcono: true });
    expect(tamanoMarca(25, false)).toEqual({ r: 3, conIcono: false });
    expect(tamanoMarca(5, true)).toEqual({ r: 5.5, conIcono: true });
    expect(tamanoMarca(11, true)).toEqual({ r: 3, conIcono: false });
    expect(radioToque(6.5)).toBe(12.5);
    expect(radioToque(3)).toBe(11);
  });

  it('una marca por portafolio, día y tipo; solo los tipos encendidos y los días con punto', () => {
    const lineas = [
      {
        id: 'A',
        movimientos: [
          mov('2026-01-05', 'aporte', 300),
          mov('2026-01-05', 'aporte', 200, '2'),
          mov('2026-01-05', 'retiro', 50),
          mov('2026-01-09', 'aporte', 10),
        ],
      },
      { id: 'B', movimientos: [mov('2026-01-06', 'aporte', 70)] },
    ];
    const todas = marcasDe(lineas, filas, new Set(['aporte', 'retiro']));
    expect(todas.map((m) => m.clave)).toEqual(['A:2026-01-05:aporte', 'A:2026-01-05:retiro']);
    expect(todas[0]).toMatchObject({ i: 1, valor: 101 });
    // B no tiene punto el 6: no se marca
    expect(marcasDe(lineas, filas, new Set(['retiro'])).map((m) => m.tipo)).toEqual(['retiro']);
    expect(marcasDe(lineas, filas, new Set())).toEqual([]);
    expect(tiposPresentes(lineas)).toEqual(['aporte', 'retiro']);
    expect(tiposPresentes([{}])).toEqual([]);
  });

  it('el detalle dice lo de este portafolio, sus unidades y en qué otros fue el resto del contrato', () => {
    const lineas = [
      {
        id: 'A',
        nombre: 'Acciones',
        movimientos: [mov('2026-01-05', 'aporte', 600), mov('2026-01-05', 'aporte', 100, '2')],
      },
      { id: 'B', nombre: 'Renta fija', movimientos: [mov('2026-01-05', 'aporte', 300)] },
      { id: 'C', nombre: 'Liquidez', movimientos: [mov('2026-01-05', 'aporte', 100)] },
    ];
    const d = detalleMovimiento(lineas, 'A', '2026-01-05', 'aporte')!;
    expect(d.portafolio).toBe('Acciones');
    expect(d.valorUnidad).toBe(100);
    expect(d.contratos.map((c) => c.contrato)).toEqual(['1', '2']);
    const [uno, dos] = d.contratos;
    expect(uno).toMatchObject({ monto: 600, unidades: 6, valorUnidad: 100, total: 1000, pct: 0.6 });
    expect(uno!.otras).toEqual([
      { nombre: 'Renta fija', monto: 300, pct: 0.3 },
      { nombre: 'Liquidez', monto: 100, pct: 0.1 },
    ]);
    // En el otro contrato todo fue en este portafolio
    expect(dos).toMatchObject({ monto: 100, total: 100, pct: 1, otras: [] });
    expect(detalleMovimiento(lineas, 'A', '2026-01-05', 'retiro')).toBeNull();
    expect(detalleMovimiento(lineas, 'Z', '2026-01-05', 'aporte')).toBeNull();
  });

  it('sin las unidades de algún movimiento no inventa el valor por unidad', () => {
    const lineas = [
      {
        id: 'A',
        nombre: 'Acciones',
        movimientos: [
          mov('2026-01-05', 'retiro', 600),
          mov('2026-01-05', 'retiro', 100, '1', null),
        ],
      },
    ];
    const [c] = detalleMovimiento(lineas, 'A', '2026-01-05', 'retiro')!.contratos;
    expect(c).toMatchObject({ monto: 700, unidades: null, valorUnidad: null });
  });

  it('el tooltip suma por portafolio y tipo lo que se movió ese día', () => {
    const lineas = [
      {
        id: 'A',
        nombre: 'Acciones',
        color: 'red',
        movimientos: [mov('2026-01-05', 'aporte', 600), mov('2026-01-05', 'aporte', 100, '2')],
      },
      {
        id: 'B',
        nombre: 'Renta fija',
        color: 'blue',
        movimientos: [mov('2026-01-05', 'retiro', 5)],
      },
    ];
    expect(movimientosDelDia(lineas, '2026-01-05', new Set(['aporte', 'retiro']))).toEqual([
      { clave: 'A:aporte', tipo: 'aporte', nombre: 'Acciones', monto: 700 },
      { clave: 'B:retiro', tipo: 'retiro', nombre: 'Renta fija', monto: 5 },
    ]);
    expect(movimientosDelDia(lineas, '2026-01-05', new Set(['retiro']))).toHaveLength(1);
  });

  it('la burbuja va centrada en la marca, debajo en la mitad de arriba y encima en la de abajo', () => {
    expect(posicionBurbuja(400, 50, 800, 224)).toEqual({
      izq: 250,
      ancho: 300,
      arriba: 64,
      abajo: null,
    });
    expect(posicionBurbuja(10, 150, 800, 224)).toEqual({
      izq: 6,
      ancho: 300,
      arriba: null,
      abajo: 88,
    });
    expect(posicionBurbuja(790, 50, 800, 224).izq).toBe(494);
    // En una gráfica angosta la burbuja se ajusta al ancho
    expect(posicionBurbuja(100, 50, 280, 224)).toMatchObject({ izq: 6, ancho: 268 });
  });

  it('los textos de la marca y de la burbuja', () => {
    expect(etiquetaMarca('aporte', '2026-11-03', 'FPV Acciones USA')).toMatch(
      /^Aporte del 3 (de )?nov(\.)? (de )?2026 en FPV Acciones USA: ver el detalle$/,
    );
    expect(tituloBurbuja('retiro', '2026-11-03')).toMatch(/^Retiro · 3 /);
  });
});
