import { analizarFicha, calidadDe, grupoDe, zonaDe } from './analisis-ficha';
import { FICHA_MIXTA, FICHA_PLAZO, FICHA_VACIA, INFORME_OBLIGATORIO } from './fichas.fixture';

describe('clasificación', () => {
  it('agrupa las clases de activo de la ficha', () => {
    expect(grupoDe('Deuda Pública')).toBe('rf-publica');
    expect(grupoDe('Deuda Privada')).toBe('rf-privada');
    expect(grupoDe('Rf. Internacional')).toBe('rf-internacional');
    expect(grupoDe('Renta Fija Local')).toBe('rf-local');
    expect(grupoDe('Renta Fija Internacional')).toBe('rf-internacional');
    expect(grupoDe('Acciones Local')).toBe('rv-local');
    expect(grupoDe('Acciones Colombia')).toBe('rv-local');
    expect(grupoDe('Rv. Internacional')).toBe('rv-internacional');
    expect(grupoDe('Acciones Internacional')).toBe('rv-internacional');
    expect(grupoDe('Alternativos')).toBe('alternativos');
    // Bitcoin aparte de los alternativos (validación con asesores, lote 2)
    expect(grupoDe('Bitcoin')).toBe('cripto');
    expect(grupoDe('Criptoactivos')).toBe('cripto');
    expect(grupoDe('Activos digitales')).toBe('cripto');
    expect(grupoDe('Inmobiliario')).toBe('alternativos');
    expect(grupoDe('Liquidez')).toBe('liquidez');
    expect(grupoDe('Derivados')).toBe('derivados');
    expect(grupoDe('Balanceados')).toBe('otros');
  });

  it('reconoce el nivel de cada calificación', () => {
    expect(calidadDe('Nación')).toBe('soberano');
    expect(calidadDe('coAAA Local')).toBe('grado-inversion');
    expect(calidadDe('coA-1+ Local')).toBe('grado-inversion');
    expect(calidadDe('F1 + Local')).toBe('grado-inversion');
    expect(calidadDe('VrR 1+ Local')).toBe('grado-inversion');
    expect(calidadDe('AA+ Internacional')).toBe('grado-inversion');
    expect(calidadDe('BB+ Internacional')).toBe('especulativo');
    expect(calidadDe('CCC Local')).toBe('especulativo');
    expect(calidadDe('Sin Calificación')).toBe('sin-calificacion');
    expect(calidadDe('Acciones')).toBe('sin-calificacion');
    expect(calidadDe('Rara 7')).toBe('otra');
  });

  it('sabe si un sector es local o del exterior', () => {
    expect(zonaDe('Financiero Local')).toBe('local');
    expect(zonaDe('Nación')).toBe('local');
    expect(zonaDe('Cuasisoberano')).toBe('local');
    expect(zonaDe('Fondo Internacional')).toBe('internacional');
    expect(zonaDe('Gobierno Extranjero')).toBe('internacional');
    expect(zonaDe('Otro')).toBe('sin-dato');
  });
});

describe('análisis de un portafolio mixto', () => {
  const a = analizarFicha(FICHA_MIXTA);

  it('grupos, perfil, calidad, zona y concentración', () => {
    expect(a.grupos.map((g) => [g.grupo, Number(g.pct.toFixed(2))])).toEqual([
      ['rf-publica', 28.91],
      ['rf-privada', 26.9],
      ['rv-internacional', 13.58],
      ['alternativos', 12.24],
      ['rv-local', 6.54],
      ['rf-internacional', 5.14],
      ['derivados', 3.85],
      ['liquidez', 2.85],
    ]);
    expect(a.rentaFija).toBeCloseTo(60.95, 2);
    expect(a.perfil).toBe('Mayormente renta fija');
    expect(a.calidad.find((c) => c.id === 'especulativo')?.pct).toBeCloseTo(3.54, 2);
    expect(a.zona?.internacional).toBeCloseTo(25.52, 2);
    expect(a.concentracion.principal).toEqual({
      emisor: 'Tesoro Nacional Ejemplo',
      pct: 28.91,
    });
    expect(a.concentracion.cinco).toBeCloseTo(49.66, 2);
    expect(a.desempeno.rent1a.diferencia).toBeCloseTo(1.56, 2);
  });

  it('claves para la conversación', () => {
    expect(a.claves).toEqual([
      'Mayormente renta fija: el 56 % está en renta fija colombiana (29 % deuda pública y 27 % deuda privada) y el 20 % en renta variable.',
      'El principal emisor es Tesoro Nacional Ejemplo, con el 29 % del portafolio.',
      'En el último año rindió 4,96 % contra 3,40 % de su índice de referencia (+1,56 puntos).',
      'El 4 % está en calificación especulativa (BB+ o menor).',
    ]);
  });
});

describe('análisis de un portafolio de renta fija a plazo', () => {
  const a = analizarFicha(FICHA_PLAZO);

  it('suma las filas de un mismo emisor y no compara sin índice', () => {
    expect(a.perfil).toBe('Renta fija');
    expect(a.emisores[0]).toEqual({
      emisor: 'Banco Ejemplo Uno S.A.',
      pct: 46.1,
      tipos: ['Deuda Privada', 'Derivados'],
    });
    expect(a.claves).toContain(
      'En el último año rindió 9,12 %; no tiene índice de referencia para compararlo.',
    );
    expect(a.claves[0]).toBe('Renta fija: 54 % renta fija internacional, 46 % deuda privada.');
    expect(a.zona?.internacional).toBeCloseTo(53.91, 2);
  });
});

describe('sin clases de activo', () => {
  it('no inventa un perfil', () => {
    const a = analizarFicha(FICHA_VACIA);
    expect(a.perfil).toBeNull();
    expect(a.grupos).toEqual([]);
    expect(a.claves).toEqual([]);
  });
});

describe('análisis de un informe mensual', () => {
  const a = analizarFicha(INFORME_OBLIGATORIO);

  it('la renta fija local es su propio grupo y cuenta como renta fija', () => {
    expect(a.grupos.map((g) => [g.grupo, g.pct])).toEqual([
      ['rf-local', 32.13],
      ['rv-internacional', 29.01],
      ['alternativos', 21.72],
      ['rv-local', 12.07],
      ['rf-internacional', 3.11],
      ['liquidez', 0.84],
    ]);
    expect(a.rentaFija).toBeCloseTo(35.24, 2);
    expect(a.rentaVariable).toBeCloseTo(41.08, 2);
    expect(a.perfil).toBe('Balanceado');
  });

  it('zona por el nombre de la clase y moneda del informe; sin calidad', () => {
    expect(a.zonaSegun).toBe('clase');
    expect(a.zona?.local).toBeCloseTo(44.2, 2);
    expect(a.zona?.internacional).toBeCloseTo(32.12, 2);
    expect(a.zona?.sinDato).toBeCloseTo(22.56, 2);
    expect(a.monedas).toEqual([
      { id: 'cop', pct: 54.39 },
      { id: 'usd', pct: 41.09 },
      { id: 'eur', pct: 0.94 },
      { id: 'otras', pct: 3.52 },
    ]);
    expect(a.calidad).toEqual([]);
  });

  it('las claves comparan con el promedio de las AFP y dicen el corte de esa rentabilidad', () => {
    expect(a.claves).toContain(
      'En el último año rindió 9,29 % contra 9,25 % del Promedio Ponderado AFPs (rentabilidad con corte Agosto 2026) (+0,04 puntos).',
    );
    expect(a.claves).toContain(
      'El 46 % está en monedas distintas al peso, sin contar la cobertura cambiaria.',
    );
  });

  it('una ficha técnica no tiene moneda y su zona sale del sector', () => {
    const f = analizarFicha(FICHA_MIXTA);
    expect(f.monedas).toBeNull();
    expect(f.zonaSegun).toBe('sector');
  });
});
