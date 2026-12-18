import { RECOMENDACIONES_MOCK } from '../data/recomendaciones.mock';
import type { RecomendacionRp } from '../interfaces/recomendacion';
import {
  buscarEnHistorial,
  comoFechaUtc,
  decisionHistorial,
  etiquetaDecision,
  etiquetaEstado,
  fechaHistorial,
  filaHistorial,
  filtrarPorPeriodo,
  OPCIONES_PERIODO,
} from './detalle-historial';

const porId = (id: string): RecomendacionRp => RECOMENDACIONES_MOCK.find((r) => r.id === id)!;
const ids = (rs: readonly RecomendacionRp[]): string[] => rs.map((r) => r.id);

/** «Hoy» de las pruebas: 1 de diciembre de 2026, 12:00 UTC */
const AHORA = Date.UTC(2026, 11, 1, 12, 0, 0);

const conModificada = (id: string, modificada: string): RecomendacionRp => ({
  ...porId('rp-0001'),
  id,
  modificada,
});

describe('fechas', () => {
  it('lee como UTC las fechas sin zona y respeta las que la traen', () => {
    expect(comoFechaUtc('2026-09-09T15:12:00').toISOString()).toBe('2026-09-09T15:12:00.000Z');
    expect(comoFechaUtc('2026-09-09T15:12:00Z').toISOString()).toBe('2026-09-09T15:12:00.000Z');
    expect(comoFechaUtc('2026-09-09T10:12:00-05:00').toISOString()).toBe(
      '2026-09-09T15:12:00.000Z',
    );
  });

  it('muestra la fecha en español, en la hora local', () => {
    expect(fechaHistorial('2026-09-09T15:12:00', '-0500')).toBe(
      '9 de septiembre de 2026 • 10:12 a. m.',
    );
    expect(fechaHistorial('2026-11-28T16:20:00', '-0500')).toBe(
      '28 de noviembre de 2026 • 11:20 a. m.',
    );
  });
});

describe('filtro por periodo', () => {
  const items = [
    conModificada('hace-10-dias', '2026-11-21T12:00:00'),
    conModificada('hace-60-dias', '2026-10-02T12:00:00'),
    conModificada('hace-200-dias', '2026-05-15T12:00:00'),
    conModificada('hace-2-anos', '2024-11-01T12:00:00'),
  ];

  it('las opciones son las de producción', () => {
    expect(OPCIONES_PERIODO.map((o) => o.etiqueta)).toEqual([
      'Filtrar por',
      'Últimos 30 días',
      'Últimos 3 meses',
      'Último año',
    ]);
  });

  it('sin filtro trae todas, de la más reciente a la más antigua', () => {
    expect(ids(filtrarPorPeriodo([...items].reverse(), 'all', AHORA))).toEqual([
      'hace-10-dias',
      'hace-60-dias',
      'hace-200-dias',
      'hace-2-anos',
    ]);
  });

  it('cuenta 30, 90 y 365 días hacia atrás por la última modificación', () => {
    expect(ids(filtrarPorPeriodo(items, '30d', AHORA))).toEqual(['hace-10-dias']);
    expect(ids(filtrarPorPeriodo(items, '3m', AHORA))).toEqual(['hace-10-dias', 'hace-60-dias']);
    expect(ids(filtrarPorPeriodo(items, '1y', AHORA))).toEqual([
      'hace-10-dias',
      'hace-60-dias',
      'hace-200-dias',
    ]);
  });

  it('incluye la que cae justo en el límite', () => {
    const limite = conModificada('limite', '2026-11-01T12:00:00');
    expect(ids(filtrarPorPeriodo([limite], '30d', AHORA))).toEqual(['limite']);
  });

  it('con los datos de ejemplo, «Último año» deja fuera las de 2025 anteriores a diciembre', () => {
    const futuros = RECOMENDACIONES_MOCK.filter((r) => !r.clienteSkandia);
    const ultimoAno = ids(filtrarPorPeriodo(futuros, '1y', AHORA));
    expect(ultimoAno).not.toContain('rp-0105');
    expect(ultimoAno[0]).toBe('rp-0102');
  });
});

describe('buscador de la página del menú', () => {
  const futuros = RECOMENDACIONES_MOCK.filter((r) => !r.clienteSkandia);

  it('sin término devuelve todas', () => {
    expect(buscarEnHistorial(futuros, '   ')).toHaveLength(futuros.length);
  });

  it('busca por nombre, apellido, documento o folio, sin importar mayúsculas', () => {
    expect(ids(buscarEnHistorial(futuros, 'laura'))).toEqual(['rp-0101']);
    expect(ids(buscarEnHistorial(futuros, 'GÓMEZ'))).toEqual(['rp-0104']);
    expect(ids(buscarEnHistorial(futuros, '900000002'))).toEqual(['rp-0103']);
    expect(ids(buscarEnHistorial(futuros, 'rp-2026-000521'))).toEqual(['rp-0102']);
  });

  it('cada dato se busca por separado (nombre y apellido juntos no coinciden)', () => {
    expect(buscarEnHistorial(futuros, 'laura torres')).toEqual([]);
  });

  it('sin coincidencias devuelve vacío', () => {
    expect(buscarEnHistorial(futuros, 'zzz')).toEqual([]);
  });
});

describe('estado y decisión', () => {
  it('etiqueta y color de cada estado', () => {
    expect(etiquetaEstado('Borrador')).toEqual({ color: 'info', texto: 'En borrador' });
    expect(etiquetaEstado('Finalizada')).toEqual({ color: 'teal', texto: 'Finalizada' });
    expect(etiquetaEstado('Radicada')).toEqual({ color: 'success', texto: 'Radicada' });
    expect(etiquetaEstado('PendienteAprobacion')).toEqual({ color: 'amarillo', texto: 'Pendiente de aprobación' });
    expect(etiquetaEstado('Otro')).toEqual({ color: 'gray', texto: 'Otro' });
  });

  it('la decisión sale del paso de selección; sin él (FastTrack o borrador) queda vacía', () => {
    expect(decisionHistorial(porId('rp-0001'))).toBe('Aceptada');
    expect(decisionHistorial(porId('rp-0002'))).toBe('NoAceptada');
    expect(decisionHistorial(porId('rp-0101'))).toBe('');
    expect(decisionHistorial(porId('rp-0003'))).toBe('');
  });

  it('etiqueta y color de cada decisión (vacía es «Fast Track», como producción)', () => {
    expect(etiquetaDecision('Aceptada')).toEqual({ color: 'success', texto: 'Aceptó recomendación' });
    expect(etiquetaDecision('NoAceptada')).toEqual({
      color: 'warning',
      texto: 'Rechazó recomendación',
    });
    expect(etiquetaDecision('')).toEqual({ color: 'danger', texto: 'Fast Track' });
  });
});

describe('filas del historial', () => {
  it('desde la ficha el título es la fecha de la última modificación', () => {
    const f = filaHistorial(porId('rp-0001'), 'cliente', '-0500');
    expect(f).toEqual({
      id: 'rp-0001',
      titulo: '9 de septiembre de 2026 • 10:48 a. m.',
      folio: 'RP-2026-000412',
      estado: { color: 'teal', texto: 'Finalizada' },
      decision: { color: 'success', texto: 'Aceptó recomendación' },
    });
  });

  it('desde el menú el título es el nombre del futuro cliente (la persona jurídica sin apellido)', () => {
    expect(filaHistorial(porId('rp-0101'), 'asesor').titulo).toBe('Laura Marcela Torres Gil');
    expect(filaHistorial(porId('rp-0102'), 'asesor').titulo).toBe('Comercializadora Andina S.A.S.');
  });
});
