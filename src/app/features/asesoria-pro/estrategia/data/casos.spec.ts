import { seleccionable } from '../logica/estrategia/contratos';
import {
  comparablesDeCaso,
  contratosDeCaso,
  CASOS_ESTRATEGIA,
  esCaso,
  perfilDeCaso,
} from './casos';
import { contratosFicticios } from './contratos-estrategia.mock';
import { comparablesFicticios } from './mercado.mock';
import { perfilFicticio } from './perfil.mock';

describe('casos del prototipo', () => {
  const contratos = contratosFicticios();
  const lista = (caso: Parameters<typeof contratosDeCaso>[0]) => {
    const s = contratosDeCaso(caso, contratos);
    return s.estado === 'ok' ? s.datos : [];
  };

  it('tiene cinco casos con título y lo que muestra', () => {
    expect(CASOS_ESTRATEGIA.map((c) => c.id)).toEqual([
      'completo',
      'sin-rp',
      'un-contrato',
      'sin-voluntario',
      'sin-respuesta',
    ]);
    expect(CASOS_ESTRATEGIA.every((c) => c.titulo && c.muestra)).toBe(true);
    expect(esCaso('sin-rp')).toBe(true);
    expect(esCaso('otro')).toBe(false);
    expect(esCaso(null)).toBe(false);
  });

  it('el caso completo deja los datos de Óscar como están', () => {
    expect(contratosDeCaso('completo', contratos)).toBe(contratos);
    const perfil = perfilFicticio();
    const p = perfilDeCaso('completo', perfil, contratos);
    expect(p.ultima).toBe(perfil.ultima);
    expect(p.recomendaciones).toBe(perfil.recomendaciones);
    const c = comparablesFicticios();
    expect(comparablesDeCaso('completo', c)).toBe(c);
  });

  it('un solo contrato voluntario: el primero, con la obligatoria y las cesantías de contexto', () => {
    const todos = lista('completo');
    const quedan = lista('un-contrato');
    expect(quedan.filter((c) => seleccionable(c.producto)).map((c) => c.numero)).toEqual([
      todos.find((c) => seleccionable(c.producto))!.numero,
    ]);
    expect(quedan.filter((c) => !seleccionable(c.producto)).length).toBe(
      todos.filter((c) => !seleccionable(c.producto)).length,
    );
    // El perfil por contrato sigue a la lista
    const p = perfilDeCaso(
      'un-contrato',
      perfilFicticio(),
      contratosDeCaso('un-contrato', contratos),
    );
    expect(p.contratos.estado === 'ok' && p.contratos.datos.map((c) => c.numero)).toEqual(
      quedan.map((c) => c.numero),
    );
  });

  it('sin fondo voluntario: nada para marcar y sin Recomendaciones Profesionales', () => {
    const quedan = lista('sin-voluntario');
    expect(quedan.length).toBeGreaterThan(0);
    expect(quedan.some((c) => seleccionable(c.producto))).toBe(false);
    const p = perfilDeCaso(
      'sin-voluntario',
      perfilFicticio(),
      contratosDeCaso('sin-voluntario', contratos),
    );
    expect(p.ultima.estado).toBe('sin-datos');
  });

  it('sin Recomendación Profesional: las dos secciones llegan sin datos, no con error', () => {
    const p = perfilDeCaso('sin-rp', perfilFicticio(), contratos);
    expect(p.recomendaciones).toEqual({ estado: 'sin-datos' });
    expect(p.ultima).toEqual({ estado: 'sin-datos' });
    expect(p.contratos.estado).toBe('ok');
  });

  it('un servicio no respondió: las Recomendaciones Profesionales y los mercados llegan con error y su servicio', () => {
    const p = perfilDeCaso('sin-respuesta', perfilFicticio(), contratos);
    expect(p.recomendaciones).toMatchObject({
      estado: 'error',
      servicio: 'Recomendaciones Profesionales',
    });
    expect(p.ultima.estado).toBe('error');
    const c = comparablesDeCaso('sin-respuesta', comparablesFicticios());
    expect(c.mercados).toMatchObject({ estado: 'error', servicio: 'barra de mercados de Monitor' });
    expect(c.indicadores.estado).toBe('ok');
    expect(lista('sin-respuesta')).toEqual(lista('completo'));
  });
});
