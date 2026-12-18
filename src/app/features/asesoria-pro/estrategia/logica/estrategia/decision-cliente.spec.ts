import {
  filasRecomendaciones,
  rpAprobada,
  TEXTOS_DECISION_CLIENTE,
  textoDecisionCliente,
} from './parte-decision';

describe('Decisión del cliente frente a la Recomendación Profesional (Legal)', () => {
  it('solo con la recomendación aprobada (finalizada o radicada): nunca sobre un borrador ni pendiente de aprobación', () => {
    expect(rpAprobada('Finalizada')).toBe(true);
    expect(rpAprobada(' radicada ')).toBe(true);
    expect(rpAprobada('PendienteAprobacion')).toBe(false);
    expect(rpAprobada('Borrador')).toBe(false);
    expect(textoDecisionCliente('PendienteAprobacion', 'Aceptada')).toBeNull();
    expect(textoDecisionCliente('Borrador', 'accepted')).toBeNull();
    expect(textoDecisionCliente('Finalizada', null)).toBeNull();
  });

  it('«acepta» o «se aparta», con los textos de Legal', () => {
    expect(TEXTOS_DECISION_CLIENTE.acepta).toBe('Cliente acepta la recomendación de Skandia');
    for (const d of ['Aceptada', 'accepted', 'Aceptó recomendación'])
      expect(textoDecisionCliente('Finalizada', d)).toBe(TEXTOS_DECISION_CLIENTE.acepta);
    for (const d of [
      'Rechazada',
      'rejected',
      'NoAceptada',
      'No aceptada',
      'Se aparta de la recomendación',
    ])
      expect(textoDecisionCliente('Radicada', d)).toBe(
        'Cliente se aparta de la recomendación de Skandia',
      );
    // Lo que no se reconoce no se traduce
    expect(textoDecisionCliente('Finalizada', 'Otra')).toBe('otra');
  });

  it('en la lista para vincular, la pendiente de aprobación no muestra la decisión del cliente', () => {
    const filas = filasRecomendaciones(
      [
        {
          id: 'a',
          folio: 'RP-1',
          fecha: '2026-12-16',
          estado: 'Finalizada',
          decisionCliente: 'Aceptada',
        },
        {
          id: 'b',
          folio: 'RP-2',
          fecha: '2026-12-16',
          estado: 'PendienteAprobacion',
          decisionCliente: 'Aceptada',
        },
      ],
      '2026-12-16',
      null,
    );
    expect(filas[0].texto).toMatch(
      /^RP-1 · .* · Finalizada · Cliente acepta la recomendación de Skandia$/,
    );
    expect(filas[1].texto).toMatch(/^RP-2 · .* · PendienteAprobacion$/);
    expect(filas[1].motivo).toBe('Sin finalizar');
  });
});
