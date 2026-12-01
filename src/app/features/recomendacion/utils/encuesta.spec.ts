import {
  ENCUESTA_PN_RP,
  RESPUESTAS_EJEMPLO_PJ,
  RESPUESTAS_EJEMPLO_PN,
} from '../data/encuesta.mock';
import {
  calcularPerfil,
  encuestaCompleta,
  letraOpcion,
  perfilPersonaJuridica,
  perfilPersonaNatural,
  preguntasEncuesta,
  puntajePersonaJuridica,
  textoSinNumero,
  tipoEmpresa,
} from './encuesta';

describe('encuesta de perfil', () => {
  it('Persona Natural y Jurídica tienen 8 preguntas cada una', () => {
    expect(ENCUESTA_PN_RP.questions.length).toBe(8);
    expect(preguntasEncuesta(false).length).toBe(8);
    expect(preguntasEncuesta(true).length).toBe(8);
    expect(preguntasEncuesta(true)[0].id).toBe('pj1');
  });

  it('solo está completa con todas respondidas', () => {
    const preguntas = preguntasEncuesta(false);
    const respuestas = { ...RESPUESTAS_EJEMPLO_PN.Prudente };
    expect(encuestaCompleta(preguntas, respuestas)).toBe(true);
    delete (respuestas as Record<string, string>)[preguntas[7].id];
    expect(encuestaCompleta(preguntas, respuestas)).toBe(false);
    expect(perfilPersonaNatural(respuestas)).toBeNull();
  });

  it('perfil de Persona Natural (cálculo del laboratorio por bandas: ≤ 10, 11-15, ≥ 16)', () => {
    expect(perfilPersonaNatural(RESPUESTAS_EJEMPLO_PN.Prudente)).toBe('Prudente');
    expect(perfilPersonaNatural(RESPUESTAS_EJEMPLO_PN.Observador)).toBe('Observador');
    expect(perfilPersonaNatural(RESPUESTAS_EJEMPLO_PN.Arriesgado)).toBe('Arriesgado');
    // 8 respuestas «A» + 2 subidas a «B» = 10: todavía Prudente; una más = 11: Observador
    const preguntas = preguntasEncuesta(false);
    const con = (n: number) =>
      Object.fromEntries(preguntas.map((p, i) => [p.id, p.opciones[i < n ? 1 : 0].codigo]));
    expect(perfilPersonaNatural(con(2))).toBe('Prudente');
    expect(perfilPersonaNatural(con(3))).toBe('Observador');
  });

  it('perfil de Persona Jurídica (puntaje local de producción: ≤ 5, 6-10, ≥ 11)', () => {
    expect(puntajePersonaJuridica(RESPUESTAS_EJEMPLO_PJ.Prudente)).toBe(5);
    expect(perfilPersonaJuridica(RESPUESTAS_EJEMPLO_PJ.Prudente)).toBe('Prudente');
    expect(perfilPersonaJuridica(RESPUESTAS_EJEMPLO_PJ.Observador)).toBe('Observador');
    expect(perfilPersonaJuridica(RESPUESTAS_EJEMPLO_PJ.Arriesgado)).toBe('Arriesgado');
    expect(perfilPersonaJuridica({ pj1: 'A' })).toBeNull();
    expect(calcularPerfil(true, RESPUESTAS_EJEMPLO_PJ.Observador)).toBe('Observador');
  });

  it('el tipo de empresa sale de la pregunta 1 de Persona Jurídica', () => {
    expect(tipoEmpresa({ pj1: 'A' })).toBe('Empresa joven');
    expect(tipoEmpresa({ pj1: 'B' })).toBe('Empresa con trayectoria');
    expect(tipoEmpresa({ pj1: 'C' })).toBe('Empresa madura');
    expect(tipoEmpresa({})).toBe('');
  });

  it('textos de pregunta y letra de opción', () => {
    expect(textoSinNumero('4. ¿Qué harías?')).toBe('¿Qué harías?');
    expect(letraOpcion(2)).toBe('C');
  });
});
