import { fmtFecha } from './formato';
import { rangoFechas, ventanaUltimoDato } from './ventana';

// Las fechas se escriben con fmtFecha (Intl): según la versión de ICU sale «30 nov 2025» o «30 de nov de 2025»
const f = fmtFecha;

describe('chip del periodo elegido', () => {
  it('dice sus dos fechas', () => {
    const fechas = rangoFechas('2025-11-30', '2026-11-29');
    expect(fechas).toBe(`${f('2025-11-30')} – ${f('2026-11-29')}`);
    expect(fechas).toMatch(/^30 .*nov.* 2025 – 29 .*nov.* 2026$/);
  });

  it('sin fecha de inicio dice solo hasta cuándo', () => {
    expect(rangoFechas(null, '2026-11-29')).toBe(`al ${f('2026-11-29')}`);
  });
});

describe('chip de otra ventana', () => {
  it('hasta el último dato', () => {
    const dato = ventanaUltimoDato('2026-11-29');
    expect(dato).toMatchObject({
      texto: 'Hasta el último dato',
      fechas: f('2026-11-29'),
      otra: true,
    });
    expect(dato.ayuda).toContain('hacia atrás');
    expect(ventanaUltimoDato(null).fechas).toBeNull();
  });
});
