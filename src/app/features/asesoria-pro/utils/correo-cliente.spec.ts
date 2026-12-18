import {
  conResumenSesion,
  ocultarNumeros,
  primerNombre,
  TEXTOS_CORREO,
  TEXTOS_CORREO_TU,
  textoCorreo,
  textosCorreo,
} from './correo-cliente';

describe('correo-cliente', () => {
  const bloques = [
    {
      titulo: 'Lo que decidimos',
      puntos: [
        { texto: 'Nueva estrategia: 2 portafolios', sub: ['FPV Uno: 60 %', 'FPV Dos: 40 %'] },
      ],
    },
    { titulo: 'Vacío', puntos: ['  '] },
    { titulo: 'Próximos pasos', puntos: ['Contrato 123456789'] },
  ];

  it('de usted por defecto: saludo con el primer nombre, introducción, secciones con puntos y cierre sin firma', () => {
    const t = textoCorreo({
      nombreCliente: 'ANA MARÍA PRUEBA',
      journey: 'Revisión de estrategia de inversión',
      bloques,
    });
    expect(t.split('\n')).toEqual([
      'Hola, Ana:',
      '',
      'Gracias por su tiempo hoy. Le comparto el resumen de nuestra conversación sobre «Revisión de estrategia de inversión».',
      '',
      'Lo que decidimos',
      '- Nueva estrategia: 2 portafolios',
      '    - FPV Uno: 60 %',
      '    - FPV Dos: 40 %',
      '',
      'Próximos pasos',
      '- Contrato •••6789',
      '',
      'Quedo a su disposición para cualquier pregunta.',
    ]);
  });

  it('de tú cambia lo que se dirige al cliente y deja lo demás', () => {
    const t = textoCorreo({
      nombreCliente: '',
      journey: 'Acompañamiento al retirar',
      bloques: [],
      tratamiento: 'tu',
    });
    expect(t).toBe(
      'Hola:\n\nGracias por tu tiempo hoy. Te comparto el resumen de nuestra conversación sobre «Acompañamiento al retirar».\n\nQuedo a tu disposición para cualquier pregunta.',
    );
    expect(textosCorreo('tu')).toBe(TEXTOS_CORREO_TU);
    expect(textosCorreo(null)).toBe(TEXTOS_CORREO);
    expect(TEXTOS_CORREO_TU.recomendacion).toBe('Tu Recomendación Profesional');
    expect(TEXTOS_CORREO_TU.rpPendiente).toBe(
      'Para hacer este cambio, haremos contigo una Recomendación Profesional.',
    );
    expect(TEXTOS_CORREO_TU.proximos).toBe(TEXTOS_CORREO.proximos);
  });

  it('con el resumen de la sesión: «Lo que hablamos» primero y lo demás al final de su sección', () => {
    const t = textoCorreo({
      nombreCliente: 'Ana',
      journey: 'Revisión de estrategia de inversión',
      bloques: [
        { titulo: 'Lo que decidimos', puntos: ['Cambiar toda su estrategia'] },
        { titulo: 'Avisos importantes', puntos: ['Simulación'] },
      ],
      resumenSesion: {
        hablado: ['Revisamos el contrato 123456789'],
        decidido: ['Mover parte a renta fija'],
        recomendacionProfesional: 'Se explicó la Recomendación Profesional',
        proximosPasos: [],
      },
    });
    expect(t.split('\n').slice(4)).toEqual([
      'Lo que hablamos',
      '- Revisamos el contrato •••6789',
      '',
      'Lo que decidimos',
      '- Cambiar toda su estrategia',
      '- Mover parte a renta fija',
      '',
      'Su Recomendación Profesional',
      '- Se explicó la Recomendación Profesional',
      '',
      'Avisos importantes',
      '- Simulación',
      '',
      'Quedo a su disposición para cualquier pregunta.',
    ]);
  });

  it('el retiro: el resumen de la sesión rodea el resumen de la conversación', () => {
    const b = conResumenSesion(
      [{ titulo: TEXTOS_CORREO.resumen, puntos: ['Monto: $1.000'] }],
      {
        hablado: ['Hablamos del retiro'],
        decidido: [],
        recomendacionProfesional: null,
        proximosPasos: ['Enviar soportes'],
      },
      TEXTOS_CORREO_TU,
    );
    expect(b.map((x) => x.titulo)).toEqual([
      'Lo que hablamos',
      'Resumen de la conversación',
      'Lo que decidimos',
      'Tu Recomendación Profesional',
      'Próximos pasos',
    ]);
    expect(b[4].puntos).toEqual(['Enviar soportes']);
    const sin = [{ titulo: 'Otro', puntos: ['x'] }];
    expect(conResumenSesion(sin, null, TEXTOS_CORREO)).toBe(sin);
  });

  it('primer nombre y números largos', () => {
    expect(primerNombre('  JUAN  pérez')).toBe('Juan');
    expect(primerNombre(null)).toBe('');
    expect(ocultarNumeros('Saldo $1.234.567 en el 2026, contrato 0012345')).toBe(
      'Saldo $1.234.567 en el 2026, contrato •••2345',
    );
  });
});
