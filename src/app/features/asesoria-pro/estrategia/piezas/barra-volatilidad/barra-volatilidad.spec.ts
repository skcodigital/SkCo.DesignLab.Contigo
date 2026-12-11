import { TestBed } from '@angular/core/testing';
import { BarraVolatilidad } from './barra-volatilidad';

describe('BarraVolatilidad', () => {
  const pintar = (valor: number, escala: number, etiquetas: boolean) => {
    TestBed.configureTestingModule({ imports: [BarraVolatilidad] });
    const f = TestBed.createComponent(BarraVolatilidad);
    f.componentRef.setInput('valor', valor);
    f.componentRef.setInput('escala', escala);
    f.componentRef.setInput('etiquetas', etiquetas);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  };

  it('pinta las tres bandas en un solo tono y la marca en la volatilidad', () => {
    const el = pintar(0.05, 0.15, true);
    const tramos = [...el.querySelectorAll<HTMLElement>('.es-bv-tramo')];
    expect(tramos).toHaveLength(3);
    expect(tramos.map((t) => t.style.left)).toEqual(['0%', '20%', '56.6667%']);
    expect(tramos[0]!.style.background).toContain('15%');
    expect(tramos[2]!.style.background).toContain('45%');
    expect(el.querySelector<HTMLElement>('.es-bv-marca')!.style.left).toBe('33.3333%');
    expect([...el.querySelectorAll('.es-bv-etq span')].map((s) => s.textContent)).toEqual([
      'Conservador',
      'Moderado',
      'Agresivo',
    ]);
  });

  it('sin etiquetas, y la marca nunca pasa del final', () => {
    const el = pintar(0.4, 0.15, false);
    expect(el.querySelector('.es-bv-etq')).toBeNull();
    expect(el.querySelector<HTMLElement>('.es-bv-marca')!.style.left).toBe('100%');
  });
});
