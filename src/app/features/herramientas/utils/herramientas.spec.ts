import { CATALOGOS, SeccionHerramientas } from '@features/herramientas/data/herramientas.mock';
import { porCategoria } from './herramientas';

const SECCIONES = Object.keys(CATALOGOS) as SeccionHerramientas[];

describe('porCategoria', () => {
  it('«Todo» devuelve el catálogo completo', () => {
    const { herramientas } = CATALOGOS.comercial;
    expect(porCategoria('todo', herramientas)).toBe(herramientas);
  });

  it('cada filtro deja solo las herramientas de su categoría', () => {
    expect(porCategoria('comunicacion', CATALOGOS.comercial.herramientas).map((h) => h.id)).toEqual([
      'tula-digital',
      'herramientas-comerciales',
      'whatsapp',
    ]);
    expect(porCategoria('facturacion', CATALOGOS.operativo.herramientas).map((h) => h.id)).toEqual([
      'facturas-gerenciales',
    ]);
  });

  it('en cada sección ningún filtro queda vacío', () => {
    for (const s of SECCIONES) {
      const { filtros, herramientas } = CATALOGOS[s];
      for (const [f] of filtros) expect(porCategoria(f, herramientas).length).toBeGreaterThan(0);
    }
  });
});
