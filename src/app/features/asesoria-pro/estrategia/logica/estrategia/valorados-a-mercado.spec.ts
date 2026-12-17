// Los casos de valoradosAMercado.test.ts de Wealth Navigator que aplican al port (sin el cuadre con el «Saldo en fondos
// cerrados» ni los vencimientos por contrato, que el DesignLab no usa). Nombres como los de Contigo, datos ficticios
import {
  cerradoHoy,
  marcaConsolidada,
  sigueCerrado,
  textoVencimiento,
  valoradoAMercado,
  valoradoSegunContigo,
  vencimientoDelNombre,
} from './valorados-a-mercado';

const HOY = '2026-11-10';

describe('portafolios valorados a mercado', () => {
  it('identifica los certificados a término, el Inmobiliario CPA y Renta Fija 2030 por el nombre', () => {
    for (const n of [
      'CAT 30/04/2027',
      'CAT 5/02/2030',
      'CAT 26/04/30',
      'CAT_Renta_Fija_Abril_2030-I',
      'CAT 12mesesL',
    ])
      expect(valoradoAMercado(n)?.tipo, n).toBe('certificado-a-termino');
    expect(valoradoAMercado('Alternat. Inmobiliario CPA')?.tipo).toBe('inmobiliario-cpa');
    expect(valoradoAMercado('Fpv Especial Inmobiliario Cpa')?.tipo).toBe('inmobiliario-cpa');
    expect(valoradoAMercado('Renta Fija 2030')?.tipo).toBe('renta-fija-2030');
    expect(valoradoAMercado('Fpv Especial Renta Fija 2030')?.tipo).toBe('renta-fija-2030');
    // Solo trae el año: el vencimiento queda por confirmar
    expect(valoradoAMercado('Renta Fija 2030')?.vencimiento).toBeNull();
  });

  it('identifica los FVP Especial que Contigo informa cerrados; el año del nombre no es su vencimiento', () => {
    for (const n of ['FVP_Especial_JP2025', 'FVP Especial JP 2025', 'FVP_Especial_RM_2023'])
      expect(valoradoAMercado(n), n).toEqual({
        tipo: 'fvp-especial',
        vencimiento: null,
        rentabilidadObjetivo: null,
      });
    // Sigue cerrado: sin vencimiento conocido
    expect(cerradoHoy({ name: 'FVP_Especial_RM_2023' }, HOY)).not.toBeNull();
    expect(valoradoAMercado('FVP Especial JP20251')).toBeNull();
  });

  it('no marca los demás, ni los Especiales que siguen por confirmar', () => {
    for (const n of [
      'FPV Especial Vista',
      'Renta Fija Colombia',
      'Renta Fija 20301',
      'RF 2029',
      'REIT',
      'Inmoval',
      'FPV Especial Inmoval / FPV_ColInmoval',
      'Inmobiliario Global',
      'Activos Alternativos',
      'Educativo Largo Plazo',
      'Acciones Catalogadas',
    ])
      expect(valoradoAMercado(n), n).toBeNull();
  });

  it('toma el vencimiento del nombre: con día, con mes y año, o por confirmar', () => {
    expect(vencimientoDelNombre('CAT 30/04/2027')).toEqual({
      fecha: '2027-04-30',
      precision: 'dia',
    });
    expect(vencimientoDelNombre('CAT 5/02/2030')).toEqual({
      fecha: '2030-02-05',
      precision: 'dia',
    });
    expect(vencimientoDelNombre('CAT 26/04/30')).toEqual({ fecha: '2030-04-26', precision: 'dia' });
    expect(vencimientoDelNombre('CAT_Renta_Fija_Abril_2030-I')).toEqual({
      fecha: '2030-04-30',
      precision: 'mes',
    });
    expect(vencimientoDelNombre('FVP Renta Fija Marzo 2029-I')).toEqual({
      fecha: '2029-03-31',
      precision: 'mes',
    });
    expect(vencimientoDelNombre('CAT 12mesesL')).toBeNull();
    expect(vencimientoDelNombre('CAT 31/02/2030')).toBeNull();
    expect(valoradoAMercado('CAT 30/04/2027')?.rentabilidadObjetivo).toBeNull();
  });

  it('dice cuándo vence', () => {
    expect(textoVencimiento({ fecha: '2027-04-30', precision: 'dia' }, HOY)).toMatch(
      /^Vence el 30/,
    );
    expect(textoVencimiento({ fecha: '2030-04-30', precision: 'mes' }, HOY)).toBe(
      'Vence en abril de 2030',
    );
    expect(textoVencimiento({ fecha: '2026-01-31', precision: 'dia' }, HOY)).toMatch(/^Venció/);
    expect(textoVencimiento(null, HOY)).toBe('Vencimiento por confirmar');
  });

  it('los que ya vencieron dejan de contar como cerrados', () => {
    const vencido = valoradoAMercado('CAT 30/04/2026')!;
    expect(sigueCerrado(vencido, HOY)).toBe(false);
    expect(sigueCerrado(valoradoAMercado('CAT 30/04/2027')!, HOY)).toBe(true);
    expect(sigueCerrado(valoradoAMercado('CAT 12mesesL')!, HOY)).toBe(true);
  });
});

describe('la marca de venta de Contigo manda sobre el nombre', () => {
  it('false es cerrado aunque el nombre no lo diga, con el vencimiento que traiga el nombre', () => {
    expect(valoradoSegunContigo({ name: 'Renta fija', disponible: false })).toEqual({
      tipo: 'sin-venta',
      vencimiento: null,
      rentabilidadObjetivo: null,
    });
    expect(
      valoradoSegunContigo({ name: 'FVP Renta Fija Marzo 2029-I', disponible: false }),
    ).toEqual({
      tipo: 'sin-venta',
      vencimiento: { fecha: '2029-03-31', precision: 'mes' },
      rentabilidadObjetivo: null,
    });
    expect(valoradoSegunContigo({ name: 'CAT 30/04/2027', disponible: false })?.tipo).toBe(
      'certificado-a-termino',
    );
  });

  it('true es abierto aunque el nombre lo parezca; sin marca, el nombre', () => {
    expect(valoradoSegunContigo({ name: 'CAT 30/04/2027', disponible: true })).toBeNull();
    expect(valoradoSegunContigo({ name: 'CAT 30/04/2027', disponible: null })?.tipo).toBe(
      'certificado-a-termino',
    );
    expect(valoradoSegunContigo({ name: 'CAT 30/04/2027' })?.tipo).toBe('certificado-a-termino');
  });

  it('cerrado hoy: con la marca false sigue cerrado aunque el vencimiento del nombre ya haya pasado', () => {
    expect(cerradoHoy({ name: 'CAT 30/04/2026', disponible: false }, HOY)).not.toBeNull();
    expect(cerradoHoy({ name: 'CAT 30/04/2026', disponible: null }, HOY)).toBeNull();
    expect(cerradoHoy({ name: 'CAT 30/04/2027', disponible: null }, HOY)).not.toBeNull();
    expect(cerradoHoy({ name: 'Renta fija', disponible: null }, HOY)).toBeNull();
  });

  it('entre contratos, la marca que traen todos los que la traen; si no coinciden, sin marca', () => {
    expect(marcaConsolidada([true, null, true])).toBe(true);
    expect(marcaConsolidada([false, undefined])).toBe(false);
    expect(marcaConsolidada([true, false])).toBeNull();
    expect(marcaConsolidada([null, undefined])).toBeNull();
    expect(marcaConsolidada([])).toBeNull();
  });
});
