import { nombreSimple } from './nombres';

describe('nombre simple de un portafolio', () => {
  it('quita el prefijo del producto, el código del fondo y los espacios de más', () => {
    expect(nombreSimple('FPV Bonos Colombia Plus                      / FPV_ColBonoPlus')).toBe(
      'Bonos Colombia Plus',
    );
    expect(nombreSimple('FVP Skandia PRO / FVP_SKPRO')).toBe('Skandia PRO');
    expect(nombreSimple('FPV Strat. Sostenible M.Riesgo / FPV_GloMRiesgo')).toBe(
      'Strat. Sostenible M.Riesgo',
    );
  });

  it('cambia los guiones bajos por espacios y deja lo demás como viene', () => {
    expect(nombreSimple('CAT_Renta_Fija_Abril_2027-II / FVP RF Abr27-II')).toBe(
      'CAT Renta Fija Abril 2027-II',
    );
    expect(nombreSimple('FVP Especial CAT 6 meses - A / FVP_CAT 6A')).toBe(
      'Especial CAT 6 meses - A',
    );
    expect(nombreSimple('Acciones Global')).toBe('Acciones Global');
  });

  it('si no queda nada, devuelve el nombre de Contigo', () => {
    expect(nombreSimple('FPV / FPV_X')).toBe('FPV / FPV_X');
  });
});
