import { RECIENTES } from '../data/busqueda';
import { coincide, iniciales, normalizar, relevancia, resaltar } from './busqueda';

describe('busqueda', () => {
  const oscar = RECIENTES[0];
  const empresa = RECIENTES[1];

  it('normaliza tildes, mayúsculas y bordes', () => {
    expect(normalizar('  Óscar HERNÁNDEZ ')).toBe('oscar hernandez');
  });

  it('encuentra por nombre sin tildes', () => {
    expect(coincide(oscar, 'hernandez')).toBe(true);
    expect(coincide(empresa, 'hernandez')).toBe(false);
  });

  it('encuentra el NIT escrito con puntos', () => {
    expect(coincide(empresa, '900.456.789')).toBe(true);
  });

  it('sin consulta muestra todo', () => {
    expect(coincide(oscar, '   ')).toBe(true);
  });

  it('resalta la coincidencia conservando las tildes del original', () => {
    expect(resaltar('Óscar Camilo', 'osc')).toEqual({ antes: '', marca: 'Ósc', despues: 'ar Camilo' });
  });

  it('sin coincidencia en el título no resalta', () => {
    expect(resaltar('Empresa ABC S.A.', '9004')).toEqual({ antes: 'Empresa ABC S.A.', marca: '', despues: '' });
  });
});

describe('busqueda predictiva', () => {
  it('arma las iniciales del avatar', () => {
    expect(iniciales('Andrés Felipe Rojas Mejía')).toBe('AF');
  });

  it('ordena primero lo que empieza por la consulta', () => {
    const [oscar] = RECIENTES;
    expect(relevancia(oscar, 'osc')).toBe(0);
    expect(relevancia(oscar, 'camilo')).toBe(1);
    expect(relevancia(oscar, 'amil')).toBe(2);
  });
});
