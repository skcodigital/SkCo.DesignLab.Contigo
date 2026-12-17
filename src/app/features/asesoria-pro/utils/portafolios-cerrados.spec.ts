import { CONTRATOS } from '../data/contratos.mock';
import { Portafolio } from '../interfaces/contrato';
import { cerradoDePortafolio, etiquetaCerrado, repartoDelRetiro } from './portafolios-cerrados';

// Datos ficticios con nombres como los de Contigo
const HOY = '2026-11-16';
const port = (nombre: string, saldo: number, disponible?: boolean | null): Portafolio => ({
  nombre,
  saldo,
  participacion: '',
  rentabilidad: null,
  ...(disponible === undefined ? {} : { disponible }),
});

describe('portafolios cerrados en el acompañamiento al retirar', () => {
  it('la marca de venta de Contigo manda; sin ella, el nombre y su vencimiento', () => {
    expect(etiquetaCerrado(port('Renta fija', 10, false), HOY)).toBe(
      'Cerrado · Vencimiento por confirmar',
    );
    expect(etiquetaCerrado(port('CAT 30/04/2027', 10, null), HOY)).toMatch(
      /^Cerrado · Vence el 30/,
    );
    expect(etiquetaCerrado(port('CAT_Renta_Fija_Abril_2030-I', 10), HOY)).toBe(
      'Cerrado · Vence en abril de 2030',
    );
    expect(etiquetaCerrado(port('CAT 30/04/2027', 10, true), HOY)).toBeNull();
    // Sin marca, un CAT que ya venció deja de estar cerrado; con la marca false sigue cerrado
    expect(cerradoDePortafolio(port('CAT 30/04/2026', 10, null), HOY)).toBeNull();
    expect(etiquetaCerrado(port('CAT 30/04/2026', 10, false), HOY)).toMatch(
      /^Cerrado · Venció el 30/,
    );
  });

  it('un portafolio sin saldo no está cerrado', () => {
    expect(cerradoDePortafolio(port('Renta fija', 0, false), HOY)).toBeNull();
  });

  it('el retiro se reparte entre los abiertos según su saldo; de los cerrados no sale', () => {
    const r = repartoDelRetiro(
      [
        port('Acciones', 30, true),
        port('CAT 30/04/2027', 50, null),
        port('Liquidez', 10, true),
        port('Renta fija', 10, false),
      ],
      100,
      HOY,
    );
    expect(r).toEqual([
      { nombre: 'Acciones', valor: 75 },
      { nombre: 'Liquidez', valor: 25 },
    ]);
    expect(repartoDelRetiro([port('Renta fija', 10, false)], 100, HOY)).toEqual([]);
  });

  it('en los contratos de Óscar ninguno está cerrado: «FPV Especial Inmoval» va sin marca y su nombre no lo cierra', () => {
    for (const c of CONTRATOS)
      for (const p of c.port) expect(cerradoDePortafolio(p, HOY), p.nombre).toBeNull();
    const finca = CONTRATOS.find((c) => c.id === 'finca')!;
    expect(finca.port.find((p) => /Inmoval/.test(p.nombre))?.disponible).toBeNull();
  });
});
