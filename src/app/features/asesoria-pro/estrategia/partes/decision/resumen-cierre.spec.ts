import { ESTADO_OBJETIVO_CLIENTE } from '../../constants/textos';
import { estadoInicial } from '../../state/estrategia.store';
import { lineaObjetivo, seccionesCierre, textoCierre } from './resumen-cierre';

describe('resumen de cierre', () => {
  const st = {
    ...estadoInicial(),
    cliente: { confirmados: ['perfil', 'liquidez'], notaCliente: '', contratos: ['1001', '1002'] },
    conversacion: { usadas: ['a', 'b'], notas: '' },
    visitadas: ['portafolio' as const, 'decision' as const],
    decision: {
      decision: 'invested',
      pasos: ['programar-seguimiento'],
      fechaSeguimiento: '2026-12-30',
      notas: '',
      rp: { id: 'rp', folio: 'RP-1', fecha: '2026-11-16', estado: 'Finalizada' },
      fuentes: { saldosAl: '2026-11-15', cortes: { desde: '2026-10-31', hasta: '2026-10-31' } },
    },
  };
  const input = {
    codigoDecision: 'invested',
    codigosPasos: ['programar-seguimiento'],
    fechaSeguimiento: '2026-12-30',
    notas: ' Llamar en diciembre ',
  };

  it('las secciones de cada parte en su orden y luego lo que se registra', () => {
    const s = seccionesCierre(st, input);
    expect(s.map((x) => x.label)).toEqual([
      'Contratos de la conversación',
      'Confirmado con el cliente',
      'Claves llevadas a la conversación',
      'Recomendación Profesional',
      'Datos del análisis',
      'Alcance',
      'Etapas conversadas',
      'Decisión del cliente',
      'Próximos pasos',
      'Seguimiento',
      'Notas',
    ]);
    const valor = (l: string) => s.find((x) => x.label === l)?.value;
    expect(valor('Contratos de la conversación')).toBe('1001, 1002');
    expect(valor('Confirmado con el cliente')).toBe(
      'su perfil de riesgo sigue vigente; si necesitará parte de estos recursos pronto',
    );
    expect(valor('Recomendación Profesional')).toBe('Vinculada (RP-1, Finalizada)');
    expect(valor('Etapas conversadas')).toBe('Composición del contrato → Decisión y seguimiento');
    expect(valor('Notas')).toBe('Llamar en diciembre');
  });

  it('sin RP vinculada queda pendiente; sin decisión con RP no se menciona', () => {
    const pendiente = seccionesCierre({ ...st, decision: { ...st.decision, rp: null } }, input);
    expect(pendiente.find((x) => x.label === 'Recomendación Profesional')?.value).toMatch(
      /^Queda pendiente de Recomendación Profesional/,
    );
    const mantener = seccionesCierre(
      { ...st, decision: { ...st.decision, decision: 'mantener-estrategia' } },
      { ...input, codigoDecision: 'mantener-estrategia' },
    );
    expect(mantener.some((x) => x.label === 'Recomendación Profesional')).toBe(false);
  });

  it('el texto lleva el journey y el cliente y una línea por sección', () => {
    const texto = textoCierre('Cliente Ficticio', [{ label: 'Alcance', value: 'X' }]);
    expect(texto).toBe('Revisión de estrategia de inversión · Cliente Ficticio\nAlcance: X');
  });

  it('el objetivo guardado va al resumen solo con «Objetivo del cliente» activo', () => {
    const conObjetivo = {
      ...st,
      cliente: {
        ...st.cliente,
        objetivo: {
          id: 'o',
          origen: 'nuevo' as const,
          tipo: 'vivienda' as const,
          nombre: 'Vivienda',
          meta: 200_000_000,
          fecha: null,
        },
      },
    };
    const objetivo = (s: { label: string; value: string }[]) =>
      s.find((x) => x.label === 'Objetivo')?.value;
    // Por defecto, el interruptor (por ahora «Muy pronto»)
    expect(seccionesCierre(conObjetivo, input)).toEqual(
      seccionesCierre(conObjetivo, input, ESTADO_OBJETIVO_CLIENTE),
    );
    expect(objetivo(seccionesCierre(conObjetivo, input, 'muy-pronto'))).toBeUndefined();
    expect(objetivo(seccionesCierre(conObjetivo, input, 'oculto'))).toBeUndefined();
    expect(objetivo(seccionesCierre(conObjetivo, input, 'activo'))).toBe(
      'Vivienda · meta $ 200.000.000',
    );
  });

  it('la línea del objetivo', () => {
    expect(
      lineaObjetivo({
        id: 'o',
        origen: 'nuevo',
        tipo: 'vivienda',
        nombre: 'Vivienda',
        meta: 200_000_000,
        fecha: null,
      }),
    ).toBe('Vivienda · meta $ 200.000.000');
  });
});
