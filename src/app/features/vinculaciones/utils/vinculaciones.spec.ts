import { FILTROS, VINCULACIONES } from '@features/vinculaciones/data/vinculaciones.mock';
import { porLinea } from './vinculaciones';

describe('porLinea', () => {
  it('«Todo» devuelve todas las vinculaciones', () => {
    expect(porLinea('todo')).toBe(VINCULACIONES);
  });

  it('cada línea deja solo su producto', () => {
    expect(porLinea('seguros').map((v) => v.titulo)).toEqual(['Skandia CREA Patrimonio']);
    expect(porLinea('fiduciaria').map((v) => v.titulo)).toEqual(['Skandia Fiduciaria S.A.']);
  });

  it('ningún filtro queda vacío', () => {
    for (const [f] of FILTROS) expect(porLinea(f).length).toBeGreaterThan(0);
  });
});
