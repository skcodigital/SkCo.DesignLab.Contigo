import { TestBed } from '@angular/core/testing';
import { DatosEstrategia } from '../../state/datos-estrategia';
import { extremos, nivelesDesempeno, nivelesDiversificacion, segmentosFamilia, tirPonderada } from './diversificacion';

describe('Diversificación y desempeño por contrato', () => {
  it('marca el de mayor y el de menor; con uno solo o casi iguales, ninguno', () => {
    const r = extremos([{ numero: 'a', valor: 1 }, { numero: 'b', valor: 3 }, { numero: 'c', valor: null }], 0.1);
    expect(r.get('b')).toBe('mas');
    expect(r.get('a')).toBe('menos');
    expect(r.has('c')).toBe(false);
    expect(extremos([{ numero: 'a', valor: 1 }], 0.1).size).toBe(0);
    expect(extremos([{ numero: 'a', valor: 1 }, { numero: 'b', valor: 1.05 }], 0.1).size).toBe(0);
  });

  it('la TIR del contrato pondera la de sus portafolios por saldo', () => {
    expect(tirPonderada([{ saldo: 300, tirPct: 10 }, { saldo: 100, tirPct: 2 }, { saldo: 50, tirPct: null }])).toBe(8);
    expect(tirPonderada([{ saldo: 100, tirPct: null }])).toBeNull();
  });

  it('las cinco familias base salen siempre en las fichas, aunque estén en 0 %', () => {
    const s = segmentosFamilia({ partes: { 'rf-publica': 60, liquidez: 40 }, sinDato: 0 }, true);
    expect(s.map((x) => x.etiqueta)).toEqual(['Renta fija', 'Renta variable', 'Liquidez', 'Alternativos', 'Derivados y otras']);
  });

  it('con los datos del laboratorio hay un más y un menos diversificado, y un mejor y un menor desempeño', () => {
    const d = TestBed.inject(DatosEstrategia);
    expect(nivelesDiversificacion(d.diversificacion()).size).toBe(2);
    expect(nivelesDesempeno(d.desempenoContratos()).size).toBe(2);
  });
});
