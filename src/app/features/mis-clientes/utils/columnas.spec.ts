import { COLUMNAS_POR_DEFECTO } from '../data/columnas';
import { alternarColumna, mostrarTodas, moverColumna, sanearColumnas } from './columnas';

describe('Mis clientes · columnas personalizables', () => {
  const base = COLUMNAS_POR_DEFECTO;

  it('oculta y vuelve a mostrar una columna', () => {
    const sinPep = alternarColumna(base, 'pep');
    expect(sinPep.find((c) => c.id === 'pep')?.visible).toBe(false);
    expect(alternarColumna(sinPep, 'pep').find((c) => c.id === 'pep')?.visible).toBe(true);
    expect(mostrarTodas(sinPep).every((c) => c.visible)).toBe(true);
  });

  it('mueve columnas y no se sale de los extremos', () => {
    const m = moverColumna(base, 'celular', -1);
    expect(m.slice(0, 2).map((c) => c.id)).toEqual(['celular', 'segmento']);
    expect(moverColumna(base, 'segmento', -1).map((c) => c.id)).toEqual(base.map((c) => c.id));
    expect(moverColumna(base, 'retiros', 1).map((c) => c.id)).toEqual(base.map((c) => c.id));
  });

  it('las semanas cotizadas y el grupo reforma están entre las columnas', () => {
    expect(base.map((c) => c.id)).toContain('semanas');
    expect(base.map((c) => c.id)).toContain('reforma');
  });

  it('sanea lo guardado: ignora columnas desconocidas o repetidas y agrega las nuevas', () => {
    const r = sanearColumnas([
      { id: 'pep', visible: false },
      { id: 'inventada', visible: true },
      { id: 'pep', visible: true },
      { id: 'saldo', visible: true },
    ]);
    expect(r.slice(0, 2)).toEqual([
      { id: 'pep', visible: false },
      { id: 'saldo', visible: true },
    ]);
    expect(r.length).toBe(base.length);
    expect(sanearColumnas('basura')).toEqual([...base]);
    expect(sanearColumnas(null)).toEqual([...base]);
  });
});
