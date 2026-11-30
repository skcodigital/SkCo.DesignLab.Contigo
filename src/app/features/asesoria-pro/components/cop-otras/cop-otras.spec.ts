import { TestBed } from '@angular/core/testing';
import { TEXTOS } from '../../constants/textos';
import { CopOtras } from './cop-otras';

describe('CopOtras · «Otras misiones»', () => {
  const pintar = (conRetiro: boolean): HTMLElement => {
    const f = TestBed.createComponent(CopOtras);
    f.componentRef.setInput('conRetiro', conRetiro);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  };

  it('cada journey lleva debajo de su nombre qué es, en palabras del asesor', () => {
    const el = pintar(true);
    expect(el.querySelector('.jy .jy-t')?.textContent?.trim()).toBe(TEXTOS.tituloJourney);
    expect(el.querySelector('.jy .jy-d')?.textContent?.trim()).toBe(TEXTOS.subtituloJourney);
  });

  it('sin journeys solo queda el aviso «Muy pronto…»', () => {
    const el = pintar(false);
    expect(el.querySelector('.jy')).toBeNull();
    expect(el.textContent).toContain('Muy pronto traeremos para ti más herramientas de acompañamiento.');
  });
});
