import {
  clasificacionDerivada,
  desajustes,
  hayPool,
  seleccionados,
  sumaDistribucion,
  type SeleccionDistribucion,
} from './categorizacion';

const VACIA: SeleccionDistribucion = { fvp: {}, fic: {}, otros: [], otrosFic: [], alcance: 'both' };

describe('categorización de la distribución', () => {
  it('toma los portafolios con porcentaje, los FIC marcados y los «Otros» con nombre', () => {
    const items = seleccionados(
      {
        ...VACIA,
        fvp: { SKPRO2: '40', SKACP: '0' },
        fic: { FORFLO: true },
        otros: [
          { fundName: 'Externo', percentage: '60', classification: 'Simple' },
          { fundName: '', percentage: '10', classification: '' },
        ],
        otrosFic: [{ fundName: 'FIC externo', percentage: '', classification: '' }],
      },
      false,
    );
    expect(items).toEqual([
      { clasificacion: 'Simple masivo', nombre: 'Skandia PRO', porcentaje: 40, linea: 'FVP' },
      {
        clasificacion: 'Simple',
        nombre: 'FIC Skandia Multiplazo',
        porcentaje: null,
        linea: 'Fiduciaria',
      },
      { clasificacion: 'Simple', nombre: 'Externo', porcentaje: 60, linea: 'Otro' },
      {
        clasificacion: 'Por clasificar',
        nombre: 'FIC externo',
        porcentaje: null,
        linea: 'Fiduciaria',
      },
    ]);
  });

  it('en persona jurídica los «Otros» se vinculan sin porcentaje', () => {
    const items = seleccionados(
      { ...VACIA, otros: [{ fundName: 'Externo', percentage: '', classification: '' }] },
      true,
    );
    expect(items).toEqual([
      { clasificacion: 'Por clasificar', nombre: 'Externo', porcentaje: null, linea: 'Otro' },
    ]);
  });

  it('respeta el alcance de la vinculación', () => {
    const s = { ...VACIA, fvp: { SKPRO2: '100' }, fic: { '2010U': true } };
    expect(seleccionados({ ...s, alcance: 'fvp' }, false).map((x) => x.linea)).toEqual(['FVP']);
    expect(seleccionados({ ...s, alcance: 'fic' }, false).map((x) => x.linea)).toEqual([
      'Fiduciaria',
    ]);
  });

  it('suma la distribución a dos decimales y detecta si hay porcentajes', () => {
    const otros = [{ fundName: 'Externo', percentage: '30', classification: '' }];
    expect(sumaDistribucion({ a: '10.111', b: '20.222' }, otros)).toBe(60.33);
    expect(hayPool({}, otros)).toBe(true);
    expect(hayPool({ a: '0' }, [{ fundName: '', percentage: '50', classification: '' }])).toBe(
      false,
    );
  });

  it('la clasificación resultante es la más exigente', () => {
    const item = (clasificacion: string) => ({
      clasificacion,
      nombre: 'x',
      porcentaje: null,
      linea: 'FVP' as const,
    });
    expect(clasificacionDerivada([])).toBe('');
    expect(clasificacionDerivada([item('Simple masivo')])).toBe('Simple masivo');
    expect(clasificacionDerivada([item('Simple masivo'), item('Simple')])).toBe('Simple');
    expect(clasificacionDerivada([item('Simple'), item('Por clasificar')])).toBe('Por clasificar');
    expect(clasificacionDerivada([item('Por clasificar'), item('Complejo')])).toBe('Complejo');
  });

  it('señala los desajustes del producto complejo con el perfil', () => {
    expect(desajustes('Observador', {})).toEqual([]);
    expect(
      desajustes('Prudente', {
        perdidas: 'Solo puede asumir pérdidas limitadas',
        portafolio: 'Más del 50% del patrimonio',
        adecuacion: 'No es adecuada',
      }),
    ).toEqual([
      'El perfil resultante es Prudente y se están seleccionando productos complejos.',
      'Capacidad de pérdida limitada con una concentración superior al 50% del patrimonio.',
      'El asesor valoró que la estructura riesgo-retorno no es adecuada para el cliente.',
    ]);
  });
});
