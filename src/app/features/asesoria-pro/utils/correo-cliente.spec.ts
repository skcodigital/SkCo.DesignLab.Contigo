import {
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

  it('primer nombre y números largos', () => {
    expect(primerNombre('  JUAN  pérez')).toBe('Juan');
    expect(primerNombre(null)).toBe('');
    expect(ocultarNumeros('Saldo $1.234.567 en el 2026, contrato 0012345')).toBe(
      'Saldo $1.234.567 en el 2026, contrato •••2345',
    );
  });
});
