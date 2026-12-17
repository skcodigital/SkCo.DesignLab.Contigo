// Los casos de Calibrador.test.tsx de Wealth Navigator, sobre la lógica pura del calibrador (sin la plantilla)
import type { PerfilRiesgo } from '../portafolios/volatilidad';
import {
  cerradosDe,
  ejecutarCalibrador,
  explicacionCalibrador,
  limiteDe,
  miPerfil,
  opcionInicial,
  textoMaximaInicial,
  textoOpcionLimite,
  textoResultado,
  textoCerrado,
  textoSinPerfil,
  TEXTO_CERRADO,
  TEXTO_CERRADO_SIN_VENTA,
  vigente,
} from './calibrador-ui';
import { seriesFicticias } from './calibrador.fixture';
import type { Pesos } from './propuesta';

// Valores de unidad inventados: la consulta a Contigo queda fuera de la prueba
const SERIES = { estado: 'ok' as const, datos: seriesFicticias() };

const NOMBRES: Record<string, string> = {
  LIQ: 'Liquidez Ficticia',
  RF: 'Renta Fija Ficticia',
  ACC: 'Acciones Ficticias',
  TEC: 'Tecnología Ficticia',
  CAT1: 'CAT 30/04/2027',
};
const nombres = (id: string) => NOMBRES[id] ?? id;

/** Calibra como el botón «Calibrar», con la opción con que arranca o la que se pida */
function calibrarCon(
  inicial: Pesos,
  perfiles: PerfilRiesgo[],
  e: { maxima?: string; fijosAsesor?: string[] } = {},
) {
  const opcion = e.maxima !== undefined ? 'maxima' : opcionInicial(perfiles);
  return ejecutarCalibrador({
    limite: limiteDe(opcion, e.maxima ?? textoMaximaInicial()),
    series: SERIES,
    hoy: inicial,
    propuesta: inicial,
    evaluar: (p) => p,
    cerrados: cerradosDe(Object.keys(inicial), nombres),
    fijosAsesor: new Set(e.fijosAsesor ?? []),
  });
}

describe('Calibrador', () => {
  it('arranca con la banda del perfil del cliente, calibra y se puede deshacer', () => {
    const inicial = { ACC: 40, TEC: 30, RF: 20, LIQ: 10 };
    const perfiles: PerfilRiesgo[] = ['moderado'];
    expect(opcionInicial(perfiles)).toBe('moderado');
    expect(textoOpcionLimite('moderado', miPerfil(perfiles))).toMatch(
      /Moderado · de 3 % a 8,5 % · su perfil/,
    );
    expect(explicacionCalibrador('3a')).toMatch(/no una recomendación/);

    const r = calibrarCon(inicial, perfiles);
    expect(r).not.toBeNull();
    const calibrada = r!.aplicar!;
    expect(Object.values(calibrada).reduce((t, v) => t + v, 0)).toBe(100);
    expect(calibrada['TEC']).toBeLessThan(30);
    expect(textoResultado(r!.hecho.resultado, nombres).texto).toMatch(
      /Listo: la volatilidad pasa de .* a .* moviendo \d+ puntos/,
    );
    expect(vigente(r!.hecho, calibrada)).not.toBeNull();

    // Deshacer vuelve a la lista de antes
    expect(r!.hecho.previo).toEqual(inicial);
  });

  it('un CAT queda fijo y el asesor puede dejar otro sin mover', () => {
    const inicial = { CAT1: 25, TEC: 35, ACC: 20, RF: 10, LIQ: 10 };
    expect(cerradosDe(Object.keys(inicial), nombres).has('CAT1')).toBe(true);
    const r = calibrarCon(inicial, ['moderado'], { fijosAsesor: ['RF'] });
    const propuesta = r!.aplicar ?? inicial;
    expect(propuesta['CAT1']).toBe(25);
    expect(propuesta['RF']).toBe(10);
  });

  it('la marca de venta de Contigo manda: lo que no se puede vender queda fijo, con su motivo', () => {
    const marca = (id: string) => (id === 'RF' ? false : id === 'CAT1' ? true : null);
    const cerrados = cerradosDe(['CAT1', 'RF', 'ACC'], nombres, marca);
    expect([...cerrados]).toEqual(['RF']);
    expect(textoCerrado(nombres('RF'), false)).toBe(TEXTO_CERRADO_SIN_VENTA);
    expect(textoCerrado(nombres('CAT1'), null)).toBe(TEXTO_CERRADO);
    expect(textoCerrado(nombres('CAT1'), false)).toBe(TEXTO_CERRADO);
  });

  it('sin un perfil único pide una volatilidad máxima válida', () => {
    expect(opcionInicial([])).toBe('maxima');
    expect(textoSinPerfil([])).toMatch(/no tiene el perfil del cliente/);
    expect(limiteDe('maxima', '90')).toBeNull();
    const r = calibrarCon({ ACC: 50, RF: 50 }, [], { maxima: '20' });
    expect(r!.aplicar).toBeNull();
    expect(textoResultado(r!.hecho.resultado, nombres).texto).toMatch(/Ya está dentro del límite/);
  });

  it('si no alcanza con esos portafolios no cambia nada y dice qué hacer', () => {
    const inicial = { ACC: 40, TEC: 30, RF: 30 };
    const r = calibrarCon(inicial, ['conservador']);
    expect(r!.aplicar).toBeNull();
    expect(textoResultado(r!.hecho.resultado, nombres).texto).toMatch(
      /no baja de .*Agrega uno de menor volatilidad/,
    );
  });
});
