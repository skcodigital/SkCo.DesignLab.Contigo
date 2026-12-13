import { fmtPctSigno, fmtSobreIpc, fmtTasaEA, fmtTir, fmtTirEA } from './formato';

/** Intl mete un espacio fino antes del % según la versión de ICU: lo quitamos para comparar */
const sinEspacios = (s: string) => s.replace(/[\u00a0\u202f\s]/g, '');

describe('formato de la TIR', () => {
  it('se muestra con dos decimales, con el signo cuando es positiva', () => {
    expect(sinEspacios(fmtTir(0.089804))).toBe('+8,98%');
  });

  it('conserva los decimales aunque la cifra redondee a una sola', () => {
    // fmtPctSigno la mostraría como "+9,0 %"; la TIR debe mostrar "+8,98 %"
    expect(sinEspacios(fmtPctSigno(0.089804))).toBe('+9,0%');
    expect(sinEspacios(fmtTir(0.089804))).toBe('+8,98%');
  });

  it('muestra el signo menos en pérdidas y dos decimales en cero', () => {
    expect(sinEspacios(fmtTir(-0.030421))).toBe('-3,04%');
    expect(sinEspacios(fmtTir(0))).toBe('0,00%');
  });

  it('dice — cuando Contigo no entregó la TIR', () => {
    expect(fmtTir(null)).toBe('—');
  });
});

describe('tasas efectivas anuales e «IPC + x»', () => {
  it('la TIR y la inflación dicen que son efectivas anuales', () => {
    expect(sinEspacios(fmtTirEA(0.07))).toBe('+7,00%EA');
    expect(sinEspacios(fmtTasaEA(0.0416))).toBe('4,16%EA');
    expect(sinEspacios(fmtTasaEA(-0.005))).toBe('−0,50%EA');
    expect(fmtTirEA(null)).toBe('—');
    expect(fmtTasaEA(null)).toBe('—');
  });

  it('lo que se le ganó a la inflación va en puntos, con su signo', () => {
    expect(fmtSobreIpc(0.02727)).toBe('IPC + 2,73');
    expect(fmtSobreIpc(-0.013)).toBe('IPC − 1,30');
    expect(fmtSobreIpc(null)).toBe('—');
  });
});
