import { estadoInicial } from '../../state/estrategia.store';
import { filasDe, resumenAlternativas } from './filas';

describe('filas del Resumen', () => {
  it('Situación: motivo, contrato y objetivo; lo que falta queda «Por definir» (null)', () => {
    const st = estadoInicial();
    expect(filasDe('situacion', st)).toEqual([
      { etiqueta: 'Motivo', valor: null },
      { etiqueta: 'Contratos', valor: null },
    ]);
    st.cliente = { confirmados: ['perfil'], notaCliente: '', contratos: ['100201'] };
    expect(filasDe('situacion', st)[1].valor).toBe('100201');
  });

  it('Alternativas: Invested con su mezcla o Autogestión con su tipo y portafolios', () => {
    expect(resumenAlternativas({ camino: null })).toBeNull();
    expect(resumenAlternativas({ camino: 'invested', mezcla: null })).toBe(
      'Estrategia Invested de Skandia',
    );
    expect(
      resumenAlternativas({
        camino: 'invested',
        mezcla: 'm1',
        nombres: { m1: 'Invested Paciente' },
      }),
    ).toBe('Invested Paciente');
    expect(
      resumenAlternativas({
        camino: 'autogestion',
        gestion: 'total',
        propuesta: { A: 60, B: 40, C: 0 },
      }),
    ).toBe('Autogestión · gestión total · 2 portafolios');
  });

  it('Decisión: la decisión registrada y, si hay, la fecha de seguimiento', () => {
    const st = estadoInicial();
    expect(filasDe('decision', st)).toEqual([{ etiqueta: 'Decisión', valor: null }]);
    st.registrada = {
      codigoDecision: 'autogestion-total',
      codigosPasos: [],
      fechaSeguimiento: '2027-01-15',
      notas: null,
      registradaEn: '2026-11-16',
      segHasta: '2027-02-14',
      accion: null,
    };
    const filas = filasDe('decision', st);
    expect(filas[0].valor).toBe('Autogestión · Gestión total');
    expect(filas[1].etiqueta).toBe('Seguimiento');
  });
});
