import { TestBed } from '@angular/core/testing';
import { RESPUESTAS_EJEMPLO_PJ, RESPUESTAS_EJEMPLO_PN } from '../data/encuesta.mock';
import type { RespuestasRp } from '../interfaces/recomendacion';
import { AsistenteStore } from './asistente.store';

const CONTEXTO = {
  cliente: {
    tipoDoc: 'C.C.',
    numeroDoc: '111111111',
    nombres: 'Cliente',
    apellidos: 'De Prueba',
    correo: 'c@ejemplo.com',
  },
  asesor: { nombre: 'Asesora,  de Prueba', documento: '80000001', correo: 'a@ejemplo.com' },
};

function responderTodo(s: AsistenteStore, respuestas: Record<string, string>): void {
  Object.entries(respuestas).forEach(([id, codigo]) => s.responder(id, codigo));
}

describe('AsistenteStore', () => {
  let s: AsistenteStore;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [AsistenteStore] });
    s = TestBed.inject(AsistenteStore);
  });

  it('precarga lo que Contigo conoce, de solo lectura', () => {
    s.precargarDesdeContigo(CONTEXTO);
    const id = s.identificacion();
    expect(id.clientDocType).toBe('C.C.');
    expect(id.clientFirstName).toBe('Cliente');
    expect(id.advisorName).toBe('Asesora de Prueba');
    expect(id.advisorQuality).toBe('Financial Planner');
    expect(id.advisoryCondition).toBe('No Independiente');
    expect(id.fillDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect([...s.soloLectura()].sort()).toEqual(
      [
        'advisorDocNumber',
        'advisorName',
        'clientDocNumber',
        'clientDocType',
        'clientEmail',
        'clientFirstName',
        'clientLastName',
        'fillDate',
        'fpEmail',
      ].sort(),
    );
    // Sin cliente (página del menú) solo el asesor y la fecha
    s.precargarDesdeContigo({ ...CONTEXTO, cliente: null });
    expect(s.soloLectura().has('clientDocNumber')).toBe(false);
  });

  it('desde el menú no deja crear la recomendación de un cliente existente', () => {
    s.bloquearDocumentos(new Set(['111111111']));
    s.cambiarIdentificacion('clientDocNumber', '222222222');
    expect(s.clienteExistente()).toBe(false);
    s.cambiarIdentificacion('clientDocNumber', '111111111');
    expect(s.clienteExistente()).toBe(true);
    expect(s.errores().some((e) => e.mensaje.includes('crea su recomendación desde la ficha del cliente'))).toBe(true);
  });

  it('calcula el perfil al responder toda la encuesta y cambia de encuesta con el NIT', () => {
    responderTodo(s, RESPUESTAS_EJEMPLO_PN.Observador);
    expect(s.encuestaCompleta()).toBe(true);
    expect(s.perfil()).toBe('Observador');
    s.cambiarIdentificacion('clientDocType', 'NIT');
    expect(s.esPJ()).toBe(true);
    expect(s.encuestaCompleta()).toBe(false);
    responderTodo(s, RESPUESTAS_EJEMPLO_PJ.Arriesgado);
    expect(s.perfil()).toBe('Arriesgado');
    expect(s.tipoEmpresa()).toBe('Empresa con trayectoria');
    expect(s.oferta()?.texto).toBe('tray_arriesgado');
  });

  it('aceptar carga la mezcla en el FVP (PN) y bloquea la distribución', () => {
    responderTodo(s, RESPUESTAS_EJEMPLO_PN.Prudente);
    s.elegirPlazo('largo');
    s.elegirObjetivo('ahorro');
    expect(s.mezcla()).toBe('PACIENTE');
    s.decidir('accepted');
    expect(s.bloqueada()).toBe(true);
    expect(s.fvp()['SKMMK']).toBe('31.9');
    expect(Object.keys(s.fvp()).length).toBe(11);
    // «Solo Fiduciaria» no aplica si el cliente aceptó
    s.cambiarAlcance('fic');
    expect(s.alcance()).toBe('both');
    // Cambiar el plazo invalida la decisión y vacía la distribución
    s.elegirPlazo('corto');
    expect(s.decision()).toBe('');
    expect(s.fvp()).toEqual({});
  });

  it('aceptar en persona jurídica vincula los FIC de la oferta', () => {
    s.cambiarIdentificacion('clientDocType', 'NIT');
    responderTodo(s, RESPUESTAS_EJEMPLO_PJ.Prudente);
    s.decidir('accepted');
    expect(s.fic()).toEqual({ FORFLO: true, '2010U': true, FOMONE: true });
  });

  it('el alcance depura lo que deja de aplicar y quitar el porcentaje borra el nombre específico', () => {
    s.cambiarPorcentajeFvp('SKPRO2', '50');
    s.marcarFic('2010U', true);
    s.cambiarAlcance('fvp');
    expect(s.fic()).toEqual({});
    s.cambiarAlcance('fic');
    expect(s.fvp()).toEqual({});

    s.cambiarAlcance('both');
    s.cambiarPorcentajeFvp('Especial Skandia CAT 6 meses', '100');
    s.elegirNombreEspecifico('Especial Skandia CAT 6 meses', 'SKTD6A');
    s.cambiarPorcentajeFvp('Especial Skandia CAT 6 meses', '0');
    expect(s.nombresEspecificos()).toEqual({});
  });

  it('Fast Track se salta el paso de recomendación y la ruta limpia la decisión', () => {
    s.decidir('rejected');
    s.elegirRuta('FastTrack');
    expect(s.pasosVisibles()).toEqual([0, 1, 2, 4]);
    expect(s.decision()).toBe('');
    s.elegirRuta('Normal');
    expect(s.pasosVisibles()).toEqual([0, 1, 2, 3, 4]);
  });

  it('navegación: avanza, retrocede y solo permite saltar a pasos alcanzables', () => {
    expect(s.esPrimerPaso()).toBe(true);
    expect(s.esClicable(2)).toBe(false);
    s.avanzar();
    expect(s.paso()).toBe(1);
    expect(s.posicion()).toBe(2);
    s.retroceder();
    expect(s.paso()).toBe(0);
    // Ya visitado
    s.irA(1);
    expect(s.paso()).toBe(1);
    // Tras intentar finalizar se libera todo
    s.marcarIntentoEnviar();
    s.irA(4);
    expect(s.esUltimoPaso()).toBe(true);
  });

  it('en «Ver» todos los pasos se pueden recorrer', () => {
    s.activarSoloVer();
    expect([0, 1, 2, 3, 4].every((p) => s.esClicable(p))).toBe(true);
  });

  it('precarga una recomendación guardada', () => {
    const r: RespuestasRp = {
      identification: null,
      survey: { surveyAnswers: { ...RESPUESTAS_EJEMPLO_PN.Arriesgado }, riskProfile: 'Arriesgado' },
      categorization: { category: 'Cliente inversionista', route: 'Normal' },
      selection: {
        objective: 'ahorro',
        term: 'muylargo',
        assignedMix: 'AUDAZ',
        pjOffer: null,
        clientDecision: 'rejected',
      },
      distribution: {
        fvpSelection: [{ id: 'SKPRO2', name: 'Skandia PRO', value: '100' }],
        ficSelection: [{ id: '2010U', name: 'FIC Skandia Efectivo', value: true }],
        otherProducts: [],
        linkageScope: 'both',
        otherFicProducts: [],
        specificNames: {},
        integralAnalysis: {},
        integralJustification: '',
        requirementChecks: {
          'Skandia PRO::Prospecto del portafolio, diligenciado y firmado': true,
        },
      },
    };
    s.precargar(r);
    expect(s.perfil()).toBe('Arriesgado');
    expect(s.mezcla()).toBe('AUDAZ');
    expect(s.fvp()).toEqual({ SKPRO2: '100' });
    expect(s.fic()).toEqual({ '2010U': true });
    // Como producción: sin «Otros» guardados la lista queda vacía; la de Fiduciaria arranca con una fila
    expect(s.otros()).toEqual([]);
    expect(s.otrosFic().length).toBe(1);
    expect(s.soloLectura().has('fillDate')).toBe(true);
    expect(s.hayProgreso()).toBe(true);
  });
});
