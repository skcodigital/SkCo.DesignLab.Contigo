import { alternativasFicticias } from '../../data/alternativas.mock';
import { CATALOGO } from '../../data/catalogo.mock';
import { ordenPrincipales, tipoPerfil, type CamposCatalogo } from './principales';

interface P extends CamposCatalogo {
  id: string;
}

const p = (id: string, clasificacion: string | null, perfil: string | null): P => ({
  id,
  clasificacion,
  perfil,
});

/** Ordena ids con un catálogo (el id es la clave en los dos lados) */
const ordenar = (ids: readonly string[], catalogo: readonly P[]) =>
  ordenPrincipales(
    ids,
    catalogo,
    (x) => x,
    (c) => c.id,
  );

describe('tipo del perfil de un portafolio', () => {
  it('Conservador o Prudente es conservador; Moderado, moderado; Arriesgado o Agresivo, agresivo', () => {
    expect(tipoPerfil('Conservador')).toBe('conservador');
    expect(tipoPerfil('Prudente')).toBe('conservador');
    expect(tipoPerfil('Moderado')).toBe('moderado');
    expect(tipoPerfil('Arriesgado')).toBe('agresivo');
    expect(tipoPerfil('Agresivo')).toBe('agresivo');
  });

  it('sin importar mayúsculas, tildes ni espacios; «Mayor riesgo» (como lo escribe Monitor) es agresivo', () => {
    expect(tipoPerfil('  CONSERVADOR ')).toBe('conservador');
    expect(tipoPerfil('moderado')).toBe('moderado');
    expect(tipoPerfil('Mayor  riesgo')).toBe('agresivo');
  });

  it('sin perfil o con uno que no se reconoce no hay tipo (ni punto)', () => {
    expect(tipoPerfil(null)).toBeNull();
    expect(tipoPerfil(undefined)).toBeNull();
    expect(tipoPerfil('')).toBeNull();
    expect(tipoPerfil('Sin perfil')).toBeNull();
    expect(tipoPerfil('NA')).toBeNull();
    expect(tipoPerfil('Observador')).toBeNull();
  });
});

describe('principales primero', () => {
  it('agrupa por clasificación: FPV - Abiertos, FPV - Especiales, los FIC y el resto', () => {
    const catalogo = [
      p('SINC', 'Sin clasificación', 'Conservador'),
      p('FIC1', 'FIC - Fiduciaria', 'Conservador'),
      p('ESP1', 'FPV - Especiales', 'Conservador'),
      p('NULO', null, 'Conservador'),
      p('ABI1', 'FPV - Abiertos', 'Arriesgado'),
      p('FIC2', 'FICs Skandia', 'Conservador'),
    ];
    expect(ordenar(['SINC', 'FIC1', 'ESP1', 'NULO', 'ABI1', 'FIC2'], catalogo)).toEqual([
      'ABI1',
      'ESP1',
      'FIC1',
      'FIC2',
      'SINC',
      'NULO',
    ]);
  });

  it('la clasificación se reconoce sin importar mayúsculas ni espacios alrededor del guion', () => {
    const catalogo = [p('B', 'fpv-especiales', null), p('A', ' FPV  -  ABIERTOS ', null)];
    expect(ordenar(['B', 'A'], catalogo)).toEqual(['A', 'B']);
  });

  it('dentro de cada clasificación, por perfil: conservador, moderado, agresivo y sin perfil', () => {
    const catalogo = [
      p('SIN', 'FPV - Abiertos', null),
      p('AGR', 'FPV - Abiertos', 'Arriesgado'),
      p('MOD', 'FPV - Abiertos', 'Moderado'),
      p('CON', 'FPV - Abiertos', 'Conservador'),
      p('PRU', 'FPV - Abiertos', 'Prudente'),
    ];
    expect(ordenar(['SIN', 'AGR', 'MOD', 'CON', 'PRU'], catalogo)).toEqual([
      'CON',
      'PRU',
      'MOD',
      'AGR',
      'SIN',
    ]);
  });

  it('un perfil que no se reconoce va con los que no tienen perfil, después de los agresivos', () => {
    const catalogo = [
      p('NA', 'FPV - Abiertos', 'NA'),
      p('RARO', 'FPV - Abiertos', 'Sin perfil'),
      p('AGR', 'FPV - Abiertos', 'Agresivo'),
    ];
    expect(ordenar(['NA', 'RARO', 'AGR'], catalogo)).toEqual(['AGR', 'NA', 'RARO']);
  });

  it('con la misma clasificación y perfil, el orden del catálogo (no el alfabético ni el de la lista)', () => {
    const catalogo = [
      p('ZETA', 'FPV - Abiertos', 'Moderado'),
      p('ALFA', 'FPV - Abiertos', 'Moderado'),
      p('MEDIO', 'FPV - Abiertos', 'Moderado'),
    ];
    expect(ordenar(['MEDIO', 'ALFA', 'ZETA'], catalogo)).toEqual(['ZETA', 'ALFA', 'MEDIO']);
  });

  it('lo que no está en el catálogo va al final, en el orden en que llegó', () => {
    const catalogo = [p('A', 'Sin clasificación', null), p('B', 'FPV - Abiertos', 'Conservador')];
    expect(ordenar(['X2', 'A', 'X1', 'B', 'X3'], catalogo)).toEqual(['B', 'A', 'X2', 'X1', 'X3']);
  });

  it('reconoce el portafolio sin importar mayúsculas y no cambia la lista que recibe', () => {
    const catalogo = [
      p('skmmk', 'FPV - Abiertos', 'Moderado'),
      p('SKTEMP', 'FPV - Abiertos', 'Conservador'),
    ];
    const lista = ['SKMMK', 'sktemp'];
    expect(ordenar(lista, catalogo)).toEqual(['sktemp', 'SKMMK']);
    expect(lista).toEqual(['SKMMK', 'sktemp']);
  });

  it('se puede reconocer por otra clave, como el nombre de Contigo', () => {
    const catalogo = [
      {
        nombre: 'FPV Acciones USA / FPV_USAAcciones',
        clasificacion: 'FPV - Abiertos',
        perfil: 'Arriesgado',
      },
      {
        nombre: 'FVP Skandia PRO / FVP_SKPRO',
        clasificacion: 'FPV - Abiertos',
        perfil: 'Conservador',
      },
    ];
    const port = [
      { nombre: 'FPV Acciones USA / FPV_USAAcciones' },
      { nombre: 'FVP Skandia PRO / FVP_SKPRO' },
    ];
    expect(
      ordenPrincipales(
        port,
        catalogo,
        (x) => x.nombre,
        (c) => c.nombre,
      ).map((x) => x.nombre),
    ).toEqual(['FVP Skandia PRO / FVP_SKPRO', 'FPV Acciones USA / FPV_USAAcciones']);
  });
});

describe('el catálogo ficticio de portafolios', () => {
  const CLASIFICACIONES = ['FPV - Abiertos', 'FPV - Especiales', 'FIC - Fiduciaria'];

  it('cada portafolio que se puede elegir trae clasificación y perfil como el catálogo de Contigo', () => {
    for (const x of CATALOGO.filter((c) => c.alternativa)) {
      expect(CLASIFICACIONES).toContain(x.clasificacion);
      expect(['Conservador', 'Moderado', 'Arriesgado']).toContain(x.perfil);
    }
  });

  it('con la regla quedan los abiertos conservadores primero y los FIC al final', () => {
    const a = alternativasFicticias().fondos;
    const fondos = a.estado === 'ok' ? a.datos : [];
    const orden = ordenPrincipales(
      fondos,
      fondos,
      (f) => f.id,
      (f) => f.id,
    );
    expect(orden.slice(0, 3).map((f) => f.id)).toEqual(['SKTEMP', 'SKPRO2', 'SKMMK']);
    const grupos = orden.map((f) => f.clasificacion);
    expect(grupos.indexOf('FPV - Especiales')).toBeGreaterThan(
      grupos.lastIndexOf('FPV - Abiertos'),
    );
    expect(grupos.indexOf('FIC - Fiduciaria')).toBeGreaterThan(
      grupos.lastIndexOf('FPV - Especiales'),
    );
  });
});
