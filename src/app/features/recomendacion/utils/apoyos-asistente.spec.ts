import {
  enlaceDeRequisito,
  enlacesDe,
  etiquetaCat,
  idCat,
  llaveFondo,
  nombreDeLlave,
  opcionesCat,
  requisitosDe,
} from './fondos';
import { FONDOS_FVP } from '../data/fondos';
import { esCiudadValida, filtrarCiudades } from './municipios';
import { resaltar } from './resaltar';
import {
  fechaLarga,
  hoyIso,
  listaFic,
  listaFvp,
  opcionTipoDocumento,
  registroFic,
  registroFvp,
} from './respuestas-asistente';
import { cop, uvtEnPesos, uvtNota } from './uvt';

describe('apoyos del asistente', () => {
  it('municipios: sin tildes ni mayúsculas, desde 2 letras y máximo 10', () => {
    expect(esCiudadValida('Medellín, Antioquia')).toBe(true);
    expect(esCiudadValida('medellin, antioquia')).toBe(true);
    expect(esCiudadValida('Medellín')).toBe(false);
    expect(filtrarCiudades('b')).toEqual([]);
    expect(filtrarCiudades('bogota')).toContain('Bogotá, Cundinamarca');
    expect(filtrarCiudades('an').length).toBe(10);
  });

  it('resalta lo escrito sin importar mayúsculas', () => {
    expect(resaltar('Bogotá, Cundinamarca', 'BOG')).toEqual([
      { texto: 'Bog', resaltado: true },
      { texto: 'otá, Cundinamarca', resaltado: false },
    ]);
    expect(resaltar('Cali', '')).toEqual([{ texto: 'Cali', resaltado: false }]);
  });

  it('UVT en pesos', () => {
    expect(cop(52374)).toBe('$52.374');
    expect(uvtEnPesos('un patrimonio de (10) UVT y')).toBe(
      'un patrimonio de (10) UVT, es decir unos $523.740 COP, y',
    );
    expect(uvtEnPesos('por valor de 1.000,5 UVT.')).toBe(
      'por valor de 1.000,5 UVT, es decir unos $52.400.187 COP.',
    );
    expect(uvtNota()).toContain('UVT 2026 ($52.374)');
  });

  it('fondos: llave, nombre e instancias de los CAT', () => {
    expect(llaveFondo(FONDOS_FVP[0])).toBe('SKACP');
    expect(nombreDeLlave(FONDOS_FVP, 'SKACP')).toBe('Skandia Strategist Acciones Colombia');
    expect(nombreDeLlave(FONDOS_FVP, 'Especial Skandia CAT 6 meses')).toBe(
      'Especial Skandia CAT 6 meses',
    );
    const cat6 = opcionesCat('Especial Skandia CAT 6 meses');
    expect(cat6.length).toBe(6);
    expect(etiquetaCat(cat6, 'SKTD6C')).toBe('FVP Especial CAT 6 meses - C');
    expect(idCat(cat6, 'FVP Especial CAT 6 meses - C')).toBe('SKTD6C');
    expect(idCat(cat6, 'texto libre')).toBe('texto libre');
    expect(opcionesCat('FIC Cerrado Skandia CAT').length).toBe(26);
    expect(opcionesCat('Skandia PRO')).toEqual([]);
  });

  it('requisitos y documentos de cada producto', () => {
    expect(requisitosDe('FVP', 'Skandia PRO')).toEqual([
      'Prospecto del portafolio, diligenciado y firmado',
    ]);
    expect(requisitosDe('Fiduciaria', 'Fondo de Capital Privado Alternativo / Impacto')).toEqual([
      'Reglamento del fondo, entregado para conocimiento del cliente (no requiere firma)',
      'Carta de aceptación del producto',
      'Tope de concentración (aplicable a Fondos de Capital Privado): el monto no puede superar el 20% del patrimonio bruto o de los ingresos líquidos, el que sea mayor',
    ]);
    const efectivo = enlacesDe('FIC Skandia Efectivo');
    expect(efectivo.map((e) => e.label)).toEqual(['Prospecto', 'Reglamento']);
    expect(enlaceDeRequisito(efectivo, 'Reglamento del fondo…')).toContain('Reglamento');
    expect(enlacesDe('Especial Skandia CAT 12 meses')).toEqual([]);
    expect(enlacesDe('Especial Skandia CAT 12 meses', 'SKT12B')[0].url).toContain(
      'CAT-12-meses_-B.pdf',
    );
  });

  it('selección para guardar y para precargar', () => {
    expect(listaFvp({ SKPRO2: '60', SKACP: '0', SKTEMP: '40' })).toEqual([
      { id: 'SKPRO2', name: 'Skandia PRO', value: '60' },
      { id: 'SKTEMP', name: 'Skandia Strategist Liquidez Colombia', value: '40' },
    ]);
    expect(listaFic({ '2010U': true, FOMONE: false })).toEqual([
      { id: '2010U', name: 'FIC Skandia Efectivo', value: true },
    ]);
    expect(registroFvp(listaFvp({ SKPRO2: '100' }))).toEqual({ SKPRO2: '100' });
    expect(registroFic(listaFic({ '2010U': true }))).toEqual({ '2010U': true });
  });

  it('fechas y tipo de documento', () => {
    expect(hoyIso(new Date(2026, 11, 1))).toBe('2026-12-01');
    expect(fechaLarga('2026-12-01')).toBe('1 de diciembre de 2026');
    expect(fechaLarga('')).toBe('');
    expect(opcionTipoDocumento('C')).toBe('C.C.');
    expect(opcionTipoDocumento('N')).toBe('NIT');
    expect(opcionTipoDocumento('C.C.')).toBe('C.C.');
  });
});
