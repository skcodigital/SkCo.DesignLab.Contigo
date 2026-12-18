import { alternativasFicticias } from '../../data/alternativas.mock';
import { HOY_ESTRATEGIA } from '../../data/calendario';
import { CATALOGO } from '../../data/catalogo.mock';
import {
  grupoClasificacion,
  ordenPrincipales,
  sePuedeAgregar,
  tipoPerfil,
  type CamposCatalogo,
} from './principales';

interface P extends CamposCatalogo {
  id: string;
}

/** Un portafolio del catálogo; sin nombre, el nombre es el id */
const p = (id: string, clasificacion: string | null, perfil: string | null, nombre = id): P => ({
  id,
  nombre,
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
  it('Conservador o Prudente es conservador; Moderado, moderado; Agresivo o Arriesgado, agresivo', () => {
    expect(tipoPerfil('Conservador')).toBe('conservador');
    expect(tipoPerfil('Prudente')).toBe('conservador');
    expect(tipoPerfil('Moderado')).toBe('moderado');
    expect(tipoPerfil('Agresivo')).toBe('agresivo');
    expect(tipoPerfil('Arriesgado')).toBe('agresivo');
  });

  it('sin importar mayúsculas, tildes ni espacios; «Mayor riesgo» (como lo escribe Monitor) es agresivo', () => {
    expect(tipoPerfil('  CONSERVADOR ')).toBe('conservador');
    expect(tipoPerfil('moderado')).toBe('moderado');
    expect(tipoPerfil('AGRESIVO')).toBe('agresivo');
    expect(tipoPerfil('Mayor  riesgo')).toBe('agresivo');
  });

  it('«NA», sin perfil o uno que no se reconoce: sin tipo (ni punto)', () => {
    expect(tipoPerfil('NA')).toBeNull();
    expect(tipoPerfil(null)).toBeNull();
    expect(tipoPerfil(undefined)).toBeNull();
    expect(tipoPerfil('')).toBeNull();
    expect(tipoPerfil('Sin perfil')).toBeNull();
    expect(tipoPerfil('Observador')).toBeNull();
  });
});

describe('grupo de la clasificación', () => {
  it('0 FPV - Abiertos, 1 FPV - Especiales, 2 FPV - CAT, 3 los FIC y 4 el resto', () => {
    expect(grupoClasificacion('FPV - Abiertos')).toBe(0);
    expect(grupoClasificacion('FPV - Especiales')).toBe(1);
    expect(grupoClasificacion('FPV - CAT')).toBe(2);
    expect(grupoClasificacion('FIC - Fiduciaria')).toBe(3);
    expect(grupoClasificacion('FICs Skandia')).toBe(3);
    for (const resto of [
      'Pensiones obligatorias',
      'Cesantías',
      'Seguros',
      'Sin clasificación',
      null,
    ])
      expect(grupoClasificacion(resto), String(resto)).toBe(4);
  });

  it('sin importar mayúsculas, tildes ni espacios alrededor del guion', () => {
    expect(grupoClasificacion(' fpv-cat ')).toBe(2);
    expect(grupoClasificacion('FPV  -  ESPECIALES')).toBe(1);
  });
});

describe('principales primero', () => {
  it('agrupa por clasificación: Abiertos, Especiales, CAT, los FIC y el resto', () => {
    const catalogo = [
      p('SINC', 'Sin clasificación', 'Conservador'),
      p('OBLI', 'Pensiones obligatorias', 'Conservador'),
      p('FIC1', 'FIC - Fiduciaria', 'Conservador'),
      p('CAT1', 'FPV - CAT', 'Conservador'),
      p('ESP1', 'FPV - Especiales', 'Conservador'),
      p('ABI1', 'FPV - Abiertos', 'Agresivo'),
    ];
    expect(ordenar(['SINC', 'OBLI', 'FIC1', 'CAT1', 'ESP1', 'ABI1'], catalogo)).toEqual([
      'ABI1',
      'ESP1',
      'CAT1',
      'FIC1',
      'OBLI',
      'SINC',
    ]);
  });

  it('dentro de cada clasificación, por perfil: conservador, moderado, agresivo y sin perfil («NA»)', () => {
    const catalogo = [
      p('SIN', 'FPV - Abiertos', 'NA'),
      p('AGR', 'FPV - Abiertos', 'Agresivo'),
      p('ARR', 'FPV - Abiertos', 'Arriesgado'),
      p('MOD', 'FPV - Abiertos', 'Moderado'),
      p('CON', 'FPV - Abiertos', 'Conservador'),
    ];
    expect(ordenar(['SIN', 'AGR', 'ARR', 'MOD', 'CON'], catalogo)).toEqual([
      'CON',
      'MOD',
      'AGR',
      'ARR',
      'SIN',
    ]);
  });

  it('con la misma clasificación y perfil, por nombre comercial: sin FPV/FVP, tildes ni mayúsculas', () => {
    const catalogo = [
      p('C', 'FPV - Abiertos', 'Agresivo', 'FPV Commodities / FPV_GloCommodit'),
      p('B', 'FPV - Abiertos', 'Agresivo', 'FVP_Skandia_Bitcoin / FVP_Sk_Bitcoin'),
      p('E', 'FPV - Abiertos', 'Agresivo', 'FPV Acciones Ecopetrol / FPV_ColAccEcope'),
      p('A', 'FPV - Abiertos', 'Agresivo', 'FVP acciones Grupo Cibest / FVP_GrupoCibest'),
      p('T', 'FPV - Abiertos', 'Agresivo', 'FPV Ácciones Nuevas Tecnología / FPV_GloNuevTecs'),
    ];
    // Acciones Ecopetrol, acciones Grupo Cibest, Ácciones Nuevas…, Commodities, Skandia Bitcoin
    expect(ordenar(['C', 'B', 'E', 'A', 'T'], catalogo)).toEqual(['E', 'A', 'T', 'C', 'B']);
  });

  it('los números del nombre van en su orden (CAT 6 antes que CAT 12)', () => {
    const catalogo = [
      p('C12', 'FPV - CAT', 'Conservador', 'FVP Especial CAT 12 meses'),
      p('C6', 'FPV - CAT', 'Conservador', 'FVP Especial CAT 6 meses'),
    ];
    expect(ordenar(['C12', 'C6'], catalogo)).toEqual(['C6', 'C12']);
  });

  it('con el mismo nombre comercial, el orden en que llegaron', () => {
    const catalogo = [
      p('X', 'FPV - Abiertos', 'Moderado', 'FPV Oportuno'),
      p('Y', 'FPV - Abiertos', 'Moderado', 'FVP oportuno'),
    ];
    expect(ordenar(['Y', 'X'], catalogo)).toEqual(['Y', 'X']);
    expect(ordenar(['X', 'Y'], catalogo)).toEqual(['X', 'Y']);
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
      p('1', 'FPV - Abiertos', 'Agresivo', 'FPV Acciones USA / FPV_USAAcciones'),
      p('2', 'FPV - Abiertos', 'Conservador', 'FVP Skandia PRO / FVP_SKPRO'),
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

describe('qué se puede agregar a una estrategia', () => {
  const hoy = '2026-11-16';
  const f = (clasificacion: string | null, ultimoValor: string | null) => ({
    clasificacion,
    ultimoValor,
  });

  it('FPV abiertos, especiales y CAT y FIC, con valor de unidad en los últimos 30 días', () => {
    for (const c of ['FPV - Abiertos', 'FPV - Especiales', 'FPV - CAT', 'FIC - Fiduciaria'])
      expect(sePuedeAgregar(f(c, '2026-11-13'), hoy), c).toBe(true);
  });

  it('pensiones obligatorias, cesantías, seguros y lo que no tiene clasificación no se ofrecen', () => {
    for (const c of ['Pensiones obligatorias', 'Cesantías', 'Seguros', 'Sin clasificación', null])
      expect(sePuedeAgregar(f(c, '2026-11-13'), hoy), String(c)).toBe(false);
  });

  it('hasta 30 días atrás se ofrece; con el valor de unidad más viejo, no', () => {
    expect(sePuedeAgregar(f('FPV - Abiertos', '2026-10-17'), hoy)).toBe(true); // 30 días
    expect(sePuedeAgregar(f('FPV - Abiertos', '2026-10-16'), hoy)).toBe(false); // 31 días
    expect(sePuedeAgregar(f('FIC - Fiduciaria', '2025-06-30'), hoy)).toBe(false);
  });

  it('sin fecha (o con una que no se lee), se ofrece', () => {
    expect(sePuedeAgregar(f('FPV - Abiertos', null), hoy)).toBe(true);
    expect(sePuedeAgregar(f('FPV - CAT', 'sin dato'), hoy)).toBe(true);
    expect(sePuedeAgregar(f('Sin clasificación', null), hoy)).toBe(false);
  });
});

describe('el catálogo ficticio de portafolios', () => {
  const a = alternativasFicticias().fondos;
  const fondos = a.estado === 'ok' ? a.datos : [];

  it('trae clasificación y perfil como el catálogo de Contigo, con CAT, obligatoria y sin clasificación', () => {
    for (const x of CATALOGO) {
      expect(x.clasificacion, x.id).toBeTruthy();
      expect(['Conservador', 'Moderado', 'Agresivo'], x.id).toContain(x.perfil);
    }
    const clasificaciones = new Set(fondos.map((x) => x.clasificacion));
    for (const c of ['FPV - Abiertos', 'FPV - Especiales', 'FPV - CAT', 'FIC - Fiduciaria'])
      expect(clasificaciones.has(c), c).toBe(true);
    expect(clasificaciones.has('Pensiones obligatorias')).toBe(true);
    expect(clasificaciones.has('Sin clasificación')).toBe(true);
    // Los CAT ficticios van en «FPV - CAT»
    for (const x of CATALOGO.filter((c) => c.tipo === 'cat'))
      expect(x.clasificacion).toBe('FPV - CAT');
  });

  it('no se ofrecen la pensión obligatoria, las cesantías ni el sin clasificación con fecha vieja', () => {
    const ofrecidos = fondos.filter((x) => sePuedeAgregar(x, HOY_ESTRATEGIA)).map((x) => x.id);
    expect(ofrecidos).not.toContain('FPOBMOD');
    expect(ofrecidos).not.toContain('FCESLP');
    expect(ofrecidos).not.toContain('SKRF19');
    const sinClasificacion = fondos.find((x) => x.id === 'SKRF19')!;
    expect(sinClasificacion.ultimoValor! < '2026-10-01').toBe(true);
    // Los CAT sí (cerrados, se ven deshabilitados en la lista)
    expect(ofrecidos).toEqual(expect.arrayContaining(['SKTD6A', 'SRF427']));
    expect(ofrecidos).toHaveLength(fondos.length - 3);
  });

  it('con la regla: abiertos conservadores por nombre primero, luego especiales, CAT, FIC y el resto', () => {
    const orden = ordenPrincipales(
      fondos,
      fondos,
      (f) => f.id,
      (f) => f.id,
    );
    // Skandia PRO, Strategist Conservador, Strategist Liquidez Col
    expect(orden.slice(0, 3).map((f) => f.id)).toEqual(['SKPRO2', 'SKMMK', 'SKTEMP']);
    const grupos = orden.map((f) => grupoClasificacion(f.clasificacion));
    expect(grupos).toEqual([...grupos].sort((x, y) => x - y));
    expect(orden.filter((f) => f.clasificacion === 'FPV - CAT').map((f) => f.id)).toEqual([
      'SRF427',
      'SKTD6A',
    ]);
    expect(orden.slice(-3).map((f) => f.id)).toEqual(['FCESLP', 'FPOBMOD', 'SKRF19']);
  });
});
