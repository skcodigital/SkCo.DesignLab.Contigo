import type { IdentificacionRp } from '../interfaces/recomendacion';
import { filaVacia } from './respuestas-asistente';
import {
  esCorreoValido,
  MENSAJE_SIN_PRODUCTOS,
  validarAsistente,
  type EntradaValidacion,
} from './validaciones';

const IDENTIFICACION: IdentificacionRp = {
  advisorName: 'Asesora de Prueba',
  advisorDocNumber: '80000001',
  advisorQuality: 'Financial Planner',
  advisorLinkType: 'Canal interno',
  advisorAmvCertification: 'Vigente',
  advisoryCondition: 'No Independiente',
  clientDocType: 'C.C.',
  clientDocNumber: '111111111',
  clientFirstName: 'Cliente',
  clientLastName: 'De Prueba',
  city: 'Bogotá, Cundinamarca',
  fillDate: '2026-12-01',
  fpEmail: 'asesora@ejemplo.com',
  clientEmail: 'cliente@ejemplo.com',
};

/** Una recomendación PN completa y válida: acepta la mezcla PACIENTE de un perfil Prudente */
function entrada(cambios: Partial<EntradaValidacion> = {}): EntradaValidacion {
  return {
    esPJ: false,
    ruta: 'Normal',
    identificacion: IDENTIFICACION,
    encuestaCompleta: true,
    perfil: 'Prudente',
    categoria: 'Cliente inversionista',
    plazo: 'largo',
    objetivo: 'ahorro',
    decision: 'rejected',
    distribucion: {
      fvp: { SKPRO2: '100' },
      fic: {},
      otros: [filaVacia(), filaVacia()],
      otrosFic: [filaVacia()],
      alcance: 'both',
      nombresEspecificos: {},
      analisisIntegral: {},
      justificacion: '',
      requisitos: { 'Skandia PRO::Prospecto del portafolio, diligenciado y firmado': true },
    },
    ...cambios,
  };
}

const conDistribucion = (d: Partial<EntradaValidacion['distribucion']>) =>
  entrada({ distribucion: { ...entrada().distribucion, ...d } });

const mensajes = (e: EntradaValidacion, paso?: number) =>
  validarAsistente(e)
    .filter((x) => paso === undefined || x.paso === paso)
    .map((x) => x.mensaje);

describe('validarAsistente', () => {
  it('una recomendación completa no tiene pendientes', () => {
    expect(validarAsistente(entrada())).toEqual([]);
  });

  describe('operativa', () => {
    it('exige su correo para la evidencia; el asesor lo deja opcional', () => {
      expect(mensajes(entrada({ operativa: true }), 0)).toEqual(['Correo de la operativa']);
      expect(mensajes(entrada({ operativa: true, identificacion: { ...IDENTIFICACION, operativeEmail: 'op@ejemplo.com' } }), 0)).toEqual([]);
      expect(mensajes(entrada(), 0)).toEqual([]);
    });

    it('valida el formato del correo de la operativa si se escribió', () => {
      const id = { ...IDENTIFICACION, operativeEmail: 'no-es-correo' };
      expect(mensajes(entrada({ identificacion: id }), 0).length).toBe(1);
    });
  });

  describe('identificación', () => {
    it('exige los campos obligatorios, y apellidos solo en persona natural', () => {
      const vacia = { ...IDENTIFICACION, advisorLinkType: '', clientLastName: '', fpEmail: '' };
      expect(mensajes(entrada({ identificacion: vacia }), 0)).toEqual([
        'Tipo de vinculación con Skandia',
        'Correo del Financial Planner (FP)',
        'Apellidos del cliente',
      ]);
      expect(
        mensajes(
          entrada({ esPJ: true, identificacion: { ...IDENTIFICACION, clientLastName: '' } }),
          0,
        ),
      ).toEqual([]);
    });

    it('la ciudad debe ser un municipio de la lista', () => {
      expect(mensajes(entrada({ identificacion: { ...IDENTIFICACION, city: '' } }), 0)).toEqual([
        'Ciudad',
      ]);
      expect(
        mensajes(entrada({ identificacion: { ...IDENTIFICACION, city: 'Bogotá D.C.' } }), 0),
      ).toEqual(['Ciudad: selecciona un municipio válido de la lista']);
      expect(
        mensajes(
          entrada({ identificacion: { ...IDENTIFICACION, city: 'bogota, cundinamarca' } }),
          0,
        ),
      ).toEqual([]);
    });

    it('valida el formato de los correos, que los documentos sean numéricos y la certificación AMV', () => {
      const id = {
        ...IDENTIFICACION,
        clientEmail: 'cliente@',
        advisorDocNumber: '80-1',
        advisorAmvCertification: 'No Vigente',
      };
      expect(mensajes(entrada({ identificacion: id }), 0)).toEqual([
        'Correo del cliente: formato de correo no válido',
        'Cédula del asesor: solo se permiten números',
        'La certificación AMV debe estar vigente (Art. 2.40.1.1.1)',
      ]);
      expect(esCorreoValido(' a@b.co ')).toBe(true);
    });
  });

  it('encuesta, categorización y recomendación', () => {
    const e = entrada({
      encuestaCompleta: false,
      ruta: '',
      categoria: '',
      plazo: '',
      objetivo: '',
      decision: '',
    });
    expect(mensajes(e, 1)).toEqual(['La encuesta de perfil debe estar completa']);
    expect(mensajes(e, 2)).toEqual([
      'Ruta de vinculación (recomendación profesional o simple masivo)',
      'Categorización del inversionista',
    ]);
    expect(mensajes(e, 3)).toEqual([
      'Plazo de la inversión',
      'Objetivo de la inversión',
      'Decisión del cliente',
    ]);
    // Persona jurídica no elige plazo ni objetivo; Fast Track se salta el paso
    expect(mensajes(entrada({ esPJ: true, plazo: '', objetivo: '', decision: '' }), 3)).toEqual([
      'Decisión del cliente',
    ]);
    expect(
      mensajes(entrada({ ruta: 'FastTrack', plazo: '', objetivo: '', decision: '' }), 3),
    ).toEqual([]);
  });

  describe('distribución', () => {
    it('exige al menos un producto', () => {
      expect(mensajes(conDistribucion({ fvp: {}, requisitos: {} }), 4)).toEqual([
        MENSAJE_SIN_PRODUCTOS,
      ]);
    });

    it('los portafolios con porcentaje deben sumar 100%', () => {
      expect(mensajes(conDistribucion({ fvp: { SKPRO2: '60' } }), 4)).toEqual([
        'La distribución de portafolios con porcentaje (FVP y «Otros») debe sumar exactamente 100% (suma 60%)',
      ]);
    });

    it('los productos en «Otro» deben clasificarse y Fast Track solo admite simples masivos', () => {
      const otros = [{ fundName: 'Producto externo', percentage: '50', classification: '' }];
      const e = conDistribucion({
        fvp: { SKPRO2: '50' },
        otros,
        requisitos: {
          'Skandia PRO::Prospecto del portafolio, diligenciado y firmado': true,
          'Producto externo::Prospecto del producto, diligenciado y firmado': true,
          'Producto externo::Reglamento, cuando corresponda, entregado para conocimiento del cliente (no requiere firma)': true,
        },
      });
      expect(mensajes(e, 4)).toEqual(["Clasificar los productos ingresados en 'Otro'"]);
      expect(mensajes({ ...e, ruta: 'FastTrack' }, 4)).toContain(
        'La ruta Fast Track solo admite productos simples masivos',
      );
    });

    it('los CAT piden su nombre específico', () => {
      const e = conDistribucion({
        fvp: { 'Especial Skandia CAT 6 meses': '100' },
        requisitos: {
          'Especial Skandia CAT 6 meses::Prospecto del portafolio, diligenciado y firmado': true,
        },
      });
      expect(mensajes(e, 4)).toEqual([
        'Indica el nombre específico de Especial Skandia CAT 6 meses',
      ]);
      expect(
        mensajes(
          {
            ...e,
            distribucion: {
              ...e.distribucion,
              nombresEspecificos: { 'Especial Skandia CAT 6 meses': 'SKTD6A' },
            },
          },
          4,
        ),
      ).toEqual([]);
    });

    it('un producto complejo exige el análisis integral y, con alertas, la justificación', () => {
      const requisitos = {
        'Skandia Oportuno::Prospecto del portafolio, diligenciado y firmado': true,
      };
      const e = conDistribucion({ fvp: { SKOPOR: '100' }, requisitos });
      expect(mensajes(e, 4)).toEqual([
        'Análisis integral (C.E. 014/25): Peso de esta inversión dentro del patrimonio total del cliente',
        'Análisis integral (C.E. 014/25): Situación financiera del cliente frente a esta inversión',
        'Análisis integral (C.E. 014/25): Capacidad del cliente para asumir pérdidas en este producto',
        'Análisis integral (C.E. 014/25): La estructura riesgo-retorno del producto es adecuada a los intereses y necesidades del cliente en este momento',
        // Perfil Prudente con productos complejos: hay alerta, así que se pide la justificación
        'Justificación del asesor certificado',
      ]);
      const analisisIntegral = {
        portafolio: 'Menos del 10% del patrimonio',
        situacion: 'Invierte excedentes; no compromete su liquidez ni sus obligaciones',
        perdidas: 'Puede asumir pérdidas parciales significativas',
        adecuacion: 'Sí, es adecuada',
      };
      expect(
        mensajes(
          { ...e, perfil: 'Observador', distribucion: { ...e.distribucion, analisisIntegral } },
          4,
        ),
      ).toEqual([]);
    });

    it('exige marcar los requisitos, salvo los del FVP cuando el cliente aceptó', () => {
      expect(mensajes(conDistribucion({ requisitos: {} }), 4)).toEqual([
        'Confirmar (marcar) los requisitos documentales de: Skandia PRO',
      ]);
      expect(mensajes({ ...conDistribucion({ requisitos: {} }), decision: 'accepted' }, 4)).toEqual(
        [],
      );
    });

    it('con alcance «solo Fiduciaria» no cuenta el FVP', () => {
      const e = conDistribucion({
        alcance: 'fic',
        fic: { '2010U': true },
        requisitos: {
          'FIC Skandia Efectivo::Prospecto del producto, diligenciado y firmado': true,
          'FIC Skandia Efectivo::Reglamento del fondo, entregado para conocimiento del cliente (no requiere firma)': true,
        },
      });
      expect(mensajes(e, 4)).toEqual([]);
    });
  });
});
