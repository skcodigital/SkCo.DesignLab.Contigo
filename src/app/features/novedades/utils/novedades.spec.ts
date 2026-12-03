import { EDICIONES, NOVEDADES, VISTAS_INICIALES } from '../data/novedades.mock';
import {
  agruparNovedades,
  deLaSemana,
  numero,
  primeraSinVer,
  sanearVistas,
  textoDonde,
} from './novedades';

describe('Novedades · Lo nuevo en Contigo', () => {
  it('agrupa por semana y filtra por tipo sin dejar grupos vacíos', () => {
    const todas = agruparNovedades(NOVEDADES, EDICIONES, 'Todas');
    expect(todas.map((g) => g.edicion.semana)).toEqual(['actual', 'anterior']);
    expect(todas.reduce((t, g) => t + g.novedades.length, 0)).toBe(NOVEDADES.length);

    const correcciones = agruparNovedades(NOVEDADES, EDICIONES, 'Corrección');
    expect(correcciones.map((g) => g.edicion.semana)).toEqual(['anterior']);
    expect(correcciones[0].novedades.every((n) => n.tipo === 'Corrección')).toBe(true);
  });

  it('destaca la primera sin ver y, si ya vio todas, la primera', () => {
    const semana = deLaSemana(NOVEDADES, 'actual');
    expect(primeraSinVer(semana, new Set())?.id).toBe(semana[0].id);
    expect(primeraSinVer(semana, new Set([semana[0].id]))?.id).toBe(semana[1].id);
    expect(primeraSinVer(semana, new Set(semana.map((n) => n.id)))?.id).toBe(semana[0].id);
  });

  it('sanea lo guardado: solo ids que existen', () => {
    expect([...sanearVistas(['mis-clientes', 'inventada', 3], NOVEDADES)]).toEqual([
      'mis-clientes',
    ]);
    expect(sanearVistas('basura', NOVEDADES).size).toBe(0);
    expect(sanearVistas(VISTAS_INICIALES, NOVEDADES).size).toBe(VISTAS_INICIALES.length);
  });

  it('cada novedad tiene 3 pasos, dónde está y un id único', () => {
    expect(new Set(NOVEDADES.map((n) => n.id)).size).toBe(NOVEDADES.length);
    for (const n of NOVEDADES) {
      expect(n.pasos.length).toBe(3);
      expect(n.donde.length).toBeGreaterThan(0);
    }
    expect(textoDonde(NOVEDADES[1])).toBe('Comercial › Simuladores');
    expect([0, 9].map(numero)).toEqual(['01', '10']);
  });
});
