import { describe, expect, it } from 'vitest';
import { ESTADO_OBJETIVO_CLIENTE, PARTES_ESTRATEGIA } from '../../constants/textos';
import { estadoInicial } from '../../state/estrategia.store';
import { resumenCierre, resumenPorPasos } from './historial-estrategia';

describe('Resumen del cierre en el historial de Planeación Pro', () => {
  it('sin cierre registrado no hay resumen', () => {
    expect(resumenCierre(estadoInicial())).toEqual([]);
  });

  it('con cierre registrado resume lo que se eligió en el acompañamiento', () => {
    const st = estadoInicial();
    const r = resumenCierre({
      ...st,
      motivo: 'revision-periodica',
      cliente: { ...st.cliente, contratos: ['100007012618'] },
      alternativas: {
        ...st.alternativas,
        camino: 'autogestion',
        gestion: 'total',
        propuesta: { A: 60, B: 40 },
        nombres: { A: 'FPV Acciones USA / FPV_USAAcciones', B: 'FVP Skandia PRO' },
      },
      decision: { ...st.decision, procesoRp: 'portal' },
      registrada: {
        codigoDecision: 'autogestion-total',
        codigosPasos: ['enviar-resumen'],
        fechaSeguimiento: '2026-12-20',
        notas: 'Revisar en marzo',
        registradaEn: '2026-12-16',
        segHasta: '2026-12-20',
        accion: null,
      },
    });
    const v = Object.fromEntries(r.map((d) => [d.etiqueta, d.valor]));
    expect(v['Motivo']).toBe('Revisión periódica de la estrategia');
    expect(v['Contratos revisados']).toBe('100007012618');
    expect(v['Estrategia armada']).toBe(
      'Autogestión · Gestión total: FPV Acciones USA 60 % · FVP Skandia PRO 40 %',
    );
    expect(v['Decisión del cliente']).toBe('Autogestión · Gestión total');
    expect(v['Recomendación Profesional']).toBe('Se hará el proceso por su Portal Clientes');
    expect(v['Próximos pasos']).toBe('Enviar el resumen al cliente');
    expect(v['Notas']).toBe('Revisar en marzo');
    expect(v['Reunión de seguimiento']).toBeTruthy();
  });

  it('el resumen por pasos trae los 5 pasos, con los portafolios y los próximos pasos', () => {
    const st = estadoInicial();
    expect(resumenPorPasos(st)).toEqual([]);
    const pasos = resumenPorPasos({
      ...st,
      motivo: 'concentracion',
      alternativas: {
        ...st.alternativas,
        camino: 'autogestion',
        gestion: 'total',
        propuesta: { A: 30, B: 70 },
        nombres: { A: 'Uno / X', B: 'Dos' },
      },
      registrada: {
        codigoDecision: 'autogestion-total',
        codigosPasos: ['enviar-resumen'],
        fechaSeguimiento: null,
        notas: null,
        registradaEn: '2026-12-16',
        segHasta: '2026-12-20',
        accion: null,
      },
    });
    // Los pasos visibles del journey, en su orden
    expect(pasos.map((p) => p.id)).toEqual(PARTES_ESTRATEGIA.map((p) => p.id));
    const de = (id: string) => pasos.find((p) => p.id === id)!;
    expect(de('situacion').filas[0]).toEqual({
      etiqueta: 'Motivo de la revisión',
      valor: 'Posible concentración del portafolio',
    });
    expect(de('alternativas').portafolios).toEqual([
      { nombre: 'Dos', pct: 70 },
      { nombre: 'Uno', pct: 30 },
    ]);
    expect(de('decision').lista).toEqual(['Enviar el resumen al cliente']);
  });

  it('«Objetivo asociado» solo con «Objetivo del cliente» activo', () => {
    const st = estadoInicial();
    const registrado = {
      ...st,
      cliente: {
        ...st.cliente,
        objetivo: {
          id: 'o',
          origen: 'nuevo' as const,
          tipo: 'vivienda' as const,
          nombre: 'Casa',
          meta: 100_000_000,
          fecha: '2030-12-01',
        },
      },
      registrada: {
        codigoDecision: 'mantener-estrategia',
        codigosPasos: [],
        fechaSeguimiento: null,
        notas: null,
        registradaEn: '2026-12-16',
        segHasta: '2026-12-20',
        accion: null,
      },
    };
    const objetivo = (pasos: ReturnType<typeof resumenPorPasos>) =>
      pasos.find((p) => p.id === 'situacion')!.filas.find((f) => f.etiqueta === 'Objetivo asociado')
        ?.valor;
    // Por defecto, el interruptor (por ahora «Muy pronto»)
    expect(resumenPorPasos(registrado)).toEqual(
      resumenPorPasos(registrado, ESTADO_OBJETIVO_CLIENTE),
    );
    expect(objetivo(resumenPorPasos(registrado, 'muy-pronto'))).toBeUndefined();
    expect(objetivo(resumenPorPasos(registrado, 'oculto'))).toBeUndefined();
    expect(objetivo(resumenPorPasos(registrado, 'activo'))).toBe(
      'Casa · meta $100.000.000 · al 01/12/2030',
    );
  });
});
