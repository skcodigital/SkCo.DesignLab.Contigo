import { estadoInicial } from '../../state/estrategia.store';
import { filasDe, resumenAlternativas } from './filas';

describe('filas del Resumen', () => {
  it('Cliente: contratos, objetivo y confirmaciones; lo que falta queda «Por definir» (null)', () => {
    const st = estadoInicial();
    expect(filasDe('cliente', st)).toEqual([
      { etiqueta: 'Contratos', valor: null },
      { etiqueta: 'Objetivo', valor: null },
      { etiqueta: 'Confirmado con el cliente', valor: '0 de 4' },
    ]);
    st.cliente = { confirmados: ['perfil'], notaCliente: '', contratos: ['100201', '100202'] };
    expect(filasDe('cliente', st)[0].valor).toBe('100201, 100202');
    expect(filasDe('cliente', st)[2].valor).toBe('1 de 4');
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
      codigoDecision: 'posponer',
      codigosPasos: [],
      fechaSeguimiento: '2027-01-15',
      notas: null,
      registradaEn: '2026-11-16',
      segHasta: '2027-02-14',
      accion: null,
    };
    const filas = filasDe('decision', st);
    expect(filas[0].valor).toBe('Posponer la decisión');
    expect(filas[1].etiqueta).toBe('Seguimiento');
  });
});
