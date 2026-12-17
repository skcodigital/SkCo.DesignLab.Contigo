import type { ValorAlternativas } from '../../interfaces/valores';
import {
  AVISO_AUTOGESTION,
  AVISO_INVESTED,
  AVISO_SIMULACION_CORREO,
  avisosDelCorreo,
  bloquesCorreoCierre,
  detalleOpcion,
  estrategiaDestacada,
  etiquetaParaCliente,
  lineaUltimaRp,
} from './correo-cierre';

const base: ValorAlternativas = {
  camino: null,
  mezcla: null,
  gestion: null,
  parcial: null,
  propuesta: {},
  ventana: '3a',
};
const total: ValorAlternativas = {
  ...base,
  camino: 'autogestion',
  gestion: 'total',
  propuesta: { UNO: 60.4, DOS: 39.6 },
  nombres: { UNO: 'FPV Uno', DOS: 'FPV Dos' },
};
const aportes: ValorAlternativas = { ...total, gestion: 'aportes' };
const invested: ValorAlternativas = {
  ...base,
  camino: 'invested',
  mezcla: 'M1',
  nombres: { M1: 'Mezcla Moderada' },
};

describe('correo-cierre', () => {
  it('el nombre de la decisión y su detalle, de usted o de tú', () => {
    expect(etiquetaParaCliente('Mantener su estrategia actual')).toBe(
      'Mantener su estrategia actual',
    );
    expect(etiquetaParaCliente('Mantener su estrategia actual', 'tu')).toBe(
      'Mantener tu estrategia actual',
    );
    expect(etiquetaParaCliente('Sus aportes y Susana', 'tu')).toBe('Tus aportes y Susana');
    expect(detalleOpcion('autogestion-total', total)).toBe(
      'Cambia toda la estrategia a 2 portafolios',
    );
    expect(detalleOpcion('autogestion-total', total, 'tu')).toBe(
      'Cambias toda la estrategia a 2 portafolios',
    );
    expect(detalleOpcion('autogestion-aportes', aportes, 'tu')).toBe(
      'Tus próximos aportes van a 2 portafolios',
    );
    expect(detalleOpcion('autogestion-parcial', base, 'tu')).toBe('Rebalanceas un portafolio');
    expect(detalleOpcion('mantener-estrategia', base, 'tu')).toBe(
      'Sigues con tu estrategia de hoy',
    );
  });

  it('la estrategia destacada solo si la decisión es la que se armó', () => {
    expect(estrategiaDestacada('autogestion-total', total)).toEqual({
      titulo: 'Nueva estrategia',
      valor: '2 portafolios',
      filas: [
        { n: 'FPV Uno', p: 60 },
        { n: 'FPV Dos', p: 40 },
      ],
    });
    expect(estrategiaDestacada('invested', total)).toBeNull();
    expect(estrategiaDestacada('invested', invested)?.valor).toBe('Mezcla Moderada');
  });

  it('los avisos: la simulación si se armó y el del camino de la decisión', () => {
    expect(avisosDelCorreo('mantener-estrategia', base)).toEqual([]);
    expect(avisosDelCorreo('autogestion-total', total)).toEqual([
      AVISO_SIMULACION_CORREO,
      AVISO_AUTOGESTION,
    ]);
    expect(avisosDelCorreo('invested', invested)).toEqual([
      AVISO_SIMULACION_CORREO,
      AVISO_INVESTED,
    ]);
    expect(AVISO_AUTOGESTION).toMatch(/^Autogestión · El cliente elige sus portafolios/);
    expect(AVISO_INVESTED).toMatch(/^Estrategia Invested de Skandia · /);
  });

  it('de tú: lo decidido con su estrategia, la Recomendación Profesional pendiente, la reunión y los avisos', () => {
    const b = bloquesCorreoCierre(
      {
        decision: 'autogestion-aportes',
        alternativas: aportes,
        pasos: ['enviar-resumen', 'confirmar-informacion', 'programar-seguimiento'],
        seguimiento: { fecha: '2026-12-23', hora: '10:00' },
        rp: null,
      },
      'tu',
    );
    expect(b.map((x) => x.titulo)).toEqual([
      'Lo que decidimos',
      'Próximos pasos',
      'Avisos importantes',
    ]);
    expect(b[0].puntos).toEqual([
      'Autogestión · Gestión de aportes futuros',
      {
        texto: 'Nueva estrategia: 2 portafolios · Tus próximos aportes van a 2 portafolios',
        sub: ['FPV Uno: 60 %', 'FPV Dos: 40 %'],
      },
    ]);
    // «Enviar el resumen» es el correo mismo y «Programar un seguimiento» ya es la reunión
    expect(b[1].puntos).toHaveLength(2);
    expect(b[1].puntos[0]).toMatch(
      /^Reunión de seguimiento: .*2026, 10:00 \(hora de Colombia\)\.$/,
    );
    expect(b[1].puntos[1]).toBe('Confirmar la información pendiente con el cliente');
  });

  it('Invested pide Recomendación Profesional: pendiente o vinculada, de usted o de tú', () => {
    const entrada = { decision: 'invested', alternativas: invested, pasos: [], seguimiento: null };
    expect(bloquesCorreoCierre({ ...entrada, rp: null }, 'tu')[1]).toEqual({
      titulo: 'Tu Recomendación Profesional',
      puntos: ['Para hacer este cambio, haremos contigo una Recomendación Profesional.'],
    });
    const vinculada = bloquesCorreoCierre({
      ...entrada,
      rp: { id: 'x', folio: 'RP-1', fecha: '2026-12-16', estado: 'Finalizada' },
    });
    expect(vinculada[1].titulo).toBe('Su Recomendación Profesional');
    expect(vinculada[1].puntos[0]).toMatch(
      /^La decisión de hoy quedó respaldada con su Recomendación Profesional del .*2026\.$/,
    );
  });

  it('la última Recomendación Profesional va primero, con lo que se sabe de ella', () => {
    const ultima = { fecha: '2026-11-12', perfil: 'Moderado', mezcla: 'Paciente' };
    expect(lineaUltimaRp(ultima)).toMatch(
      /^Su última Recomendación Profesional es del .*2026: perfil Moderado, mezcla Paciente\.$/,
    );
    expect(lineaUltimaRp({ fecha: null, perfil: null, mezcla: 'Paciente' }, 'tu')).toBe(
      'Tu última Recomendación Profesional: mezcla Paciente.',
    );
    expect(lineaUltimaRp({ fecha: null, perfil: null, mezcla: null })).toBe(
      'Su última Recomendación Profesional.',
    );
    const b = bloquesCorreoCierre({
      decision: 'invested',
      alternativas: invested,
      pasos: [],
      seguimiento: null,
      rp: null,
      ultima,
    });
    expect(b[1].puntos).toEqual([
      lineaUltimaRp(ultima),
      'Para hacer este cambio, haremos con usted una Recomendación Profesional.',
    ]);
  });

  it('fuera de su perfil: la constancia de que se aparta, aunque la decisión no pida Recomendación Profesional', () => {
    const entrada = {
      decision: 'autogestion-total',
      alternativas: total,
      pasos: [],
      seguimiento: null,
      rp: null,
    };
    expect(bloquesCorreoCierre(entrada).map((b) => b.titulo)).not.toContain(
      'Su Recomendación Profesional',
    );
    const fuera = bloquesCorreoCierre({ ...entrada, fueraDePerfil: true });
    expect(fuera[1]).toEqual({
      titulo: 'Su Recomendación Profesional',
      puntos: [
        'La estrategia elegida está por fuera de su perfil de riesgo. Para registrarla, haremos una Recomendación Profesional en la que usted deja constancia de que se aparta de la recomendación de Skandia para su perfil y asume ese riesgo.',
      ],
    });
    expect(bloquesCorreoCierre({ ...entrada, fueraDePerfil: true }, 'tu')[1].puntos[0]).toBe(
      'La estrategia elegida está por fuera de tu perfil de riesgo. Para registrarla, haremos una Recomendación Profesional en la que dejas constancia de que te apartas de la recomendación de Skandia para tu perfil y asumes ese riesgo.',
    );
  });
});
