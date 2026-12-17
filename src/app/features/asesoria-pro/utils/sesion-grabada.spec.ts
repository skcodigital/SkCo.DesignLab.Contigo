import { GUIONES_SESION } from '../data/guion-sesion.mock';
import {
  formatoTiempo,
  resumenDe,
  SECCIONES_RESUMEN,
  SEGUNDOS_POR_PARTE,
  segmentosHasta,
  SIN_CONTENIDO,
  textoDelResumen,
  textoDeTranscripcion,
  type LineaGuion,
} from './sesion-grabada';

const GUION: readonly LineaGuion[] = [
  { hablante: 'Asesor', texto: 'Hola', resumen: { en: 'hablado', texto: 'Saludamos' } },
  { hablante: 'Cliente', texto: 'Quiero cambiar', resumen: { en: 'decidido', texto: 'Cambia' } },
  { hablante: 'Asesor', texto: 'Haremos la RP', resumen: { en: 'rp', texto: 'Se habló de la RP' } },
  { hablante: 'Cliente', texto: 'Gracias' },
];
const parte = SEGUNDOS_POR_PARTE * 1000;

describe('sesion-grabada', () => {
  it('una parte por cada tramo grabado; la que se está diciendo entra solo al terminar', () => {
    expect(segmentosHasta(GUION, parte - 1, 'virtual')).toEqual([]);
    expect(segmentosHasta(GUION, parte * 1.5, 'virtual').map((s) => s.texto)).toEqual(['Hola']);
    expect(segmentosHasta(GUION, parte * 1.5, 'virtual', true).map((s) => s.texto)).toEqual([
      'Hola',
      'Quiero cambiar',
    ]);
    expect(segmentosHasta(GUION, parte * 99, 'virtual')).toHaveLength(GUION.length);
    expect(segmentosHasta(GUION, parte * 2, 'virtual')[1]).toEqual({
      linea: 1,
      inicio: SEGUNDOS_POR_PARTE,
      hablante: 'Cliente',
      texto: 'Quiero cambiar',
    });
  });

  it('en presencial no se sabe quién habla: todo es «Conversación»', () => {
    expect(new Set(segmentosHasta(GUION, parte * 4, 'presencial').map((s) => s.hablante))).toEqual(
      new Set(['Conversación']),
    );
  });

  it('el resumen solo lleva lo que ya se transcribió', () => {
    const dos = resumenDe(GUION, segmentosHasta(GUION, parte * 2, 'virtual'));
    expect(dos).toEqual({
      hablado: ['Saludamos'],
      decidido: ['Cambia'],
      recomendacionProfesional: null,
      proximosPasos: [],
      alertas: [],
    });
    expect(
      resumenDe(GUION, segmentosHasta(GUION, parte * 4, 'virtual')).recomendacionProfesional,
    ).toBe('Se habló de la RP');
  });

  it('copiar: la transcripción con su minuto y quién habla, y el resumen por secciones', () => {
    const segs = segmentosHasta(GUION, parte * 2, 'virtual');
    expect(textoDeTranscripcion(segs)).toBe(
      `[00:00] Asesor: Hola\n[00:0${SEGUNDOS_POR_PARTE}] Cliente: Quiero cambiar`,
    );
    const texto = textoDelResumen(resumenDe(GUION, segs));
    expect(texto.split('\n\n')).toHaveLength(SECCIONES_RESUMEN.length);
    expect(texto).toContain('Lo que se habló\n- Saludamos');
    expect(texto).toContain(`Recomendación Profesional\n${SIN_CONTENIDO}`);
    expect(formatoTiempo(187)).toBe('03:07');
    expect(formatoTiempo(3735)).toBe('1:02:15');
  });

  it('los guiones ficticios: sin números largos y con algo para cada sección en la estrategia', () => {
    for (const guion of Object.values(GUIONES_SESION)) {
      for (const l of guion) expect(l.texto + (l.resumen?.texto ?? '')).not.toMatch(/\d{4,}/);
    }
    const r = resumenDe(
      GUIONES_SESION.estrategia,
      segmentosHasta(GUIONES_SESION.estrategia, parte * 99, 'virtual'),
    );
    expect(r.hablado.length).toBeGreaterThan(0);
    expect(r.decidido.length).toBeGreaterThan(0);
    expect(r.recomendacionProfesional).not.toBeNull();
    expect(r.proximosPasos.length).toBeGreaterThan(0);
    expect(r.alertas.length).toBeGreaterThan(0);
  });
});
