import { FILTROS, HERRAMIENTAS } from '@features/herramientas/data/herramientas.mock';
import { porCategoria } from './herramientas';

describe('porCategoria', () => {
  it('«Todo» devuelve el catálogo completo', () => {
    expect(porCategoria('todo')).toBe(HERRAMIENTAS);
  });

  it('cada filtro deja solo las herramientas de su categoría', () => {
    expect(porCategoria('comunicacion').map((h) => h.id)).toEqual(['tula-digital', 'herramientas-comerciales', 'whatsapp']);
    expect(porCategoria('gestion').every((h) => h.categoria === 'gestion')).toBe(true);
  });

  it('ningún filtro queda vacío', () => {
    for (const [f] of FILTROS) expect(porCategoria(f).length).toBeGreaterThan(0);
  });
});
