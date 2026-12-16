import { TestBed } from '@angular/core/testing';
import { DatosEstrategia } from '../../state/datos-estrategia';
import { diapositivasDe, NOTA_LEGAL_PRESENTACION } from './diapositivas';

describe('Resumen del portafolio (wrapped) · diapositivas', () => {
  const armar = () => {
    const datos = TestBed.inject(DatosEstrategia);
    const contratos = datos.seleccion(undefined, []).contratos ?? [];
    return diapositivasDe({
      nombre: datos.cliente.nombre,
      diagnostico: datos.diagnostico(contratos),
      desempeno: datos.desempeno(contratos, '12m').filas,
    });
  };

  it('arranca con el saldo invertido y cierra con la conversación, sin ser una recomendación', () => {
    const d = armar();
    expect(d[0].id).toBe('inicio');
    expect(d[0].cifra).toMatch(/\$/);
    expect(d.at(-1)?.id).toBe('cierre');
    expect(d.at(-1)?.texto).toContain('no es una recomendación');
    // La misma nota legal de la presentación de la estrategia, en la última diapositiva
    expect(d.at(-1)?.nota).toBe(NOTA_LEGAL_PRESENTACION);
    expect(d.at(-1)?.nota).toContain('Decreto 1239 de 2024');
    expect(d.filter((x) => x.nota === NOTA_LEGAL_PRESENTACION)).toHaveLength(1);
    expect(d.find((x) => x.id === 'composicion')?.grafica?.tipo).toBe('dona');
    expect(d.find((x) => x.id === 'liquidez')?.grafica?.tipo).toBe('puntos');
  });

  it('muestra la liquidez, la concentración y la advertencia de rentabilidades pasadas', () => {
    const d = armar();
    expect(d.some((x) => x.id === 'liquidez')).toBe(true);
    expect(d.some((x) => x.id === 'concentracion')).toBe(true);
    expect(d.find((x) => x.id === 'desempeno')?.nota).toContain('no garantizan');
  });

  it('sin posiciones con saldo no arma diapositivas', () => {
    const datos = TestBed.inject(DatosEstrategia);
    const base = datos.diagnostico([]);
    expect(
      diapositivasDe({ nombre: 'Ana', diagnostico: { ...base, pos: { ...base.pos, posiciones: [] } }, desempeno: [] }),
    ).toEqual([]);
  });
});
