import { resaltar } from './resaltar';

describe('resaltar', () => {
  it('parte el texto en tramos con las cifras en negrilla, en orden', () => {
    expect(
      resaltar('Saldrían $3 M de 2 portafolios y entrarían $3 M a 1 portafolio.', ['$3 M', '$3 M']),
    ).toEqual([
      { texto: 'Saldrían ', resaltado: false },
      { texto: '$3 M', resaltado: true },
      { texto: ' de 2 portafolios y entrarían ', resaltado: false },
      { texto: '$3 M', resaltado: true },
      { texto: ' a 1 portafolio.', resaltado: false },
    ]);
  });

  it('lo que no aparece se omite y sin partes queda el texto entero', () => {
    expect(resaltar('Sin cambio.', ['$1 M', ''])).toEqual([
      { texto: 'Sin cambio.', resaltado: false },
    ]);
    expect(resaltar('$1 M', ['$1 M'])).toEqual([{ texto: '$1 M', resaltado: true }]);
  });
});
