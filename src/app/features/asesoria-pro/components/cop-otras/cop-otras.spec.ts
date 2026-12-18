import { TestBed } from '@angular/core/testing';
import { TEXTOS } from '../../constants/textos';
import { CopOtras } from './cop-otras';

describe('CopOtras · «Otras misiones»', () => {
  const pintar = (): HTMLElement => {
    const f = TestBed.createComponent(CopOtras);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  };

  it('lista todas las misiones, cada una con qué es en palabras del asesor', () => {
    const el = pintar();
    const titulos = [...el.querySelectorAll('.jy .jy-t')].map((t) => t.textContent?.trim());
    const subtitulos = [...el.querySelectorAll('.jy .jy-d')].map((t) => t.textContent?.trim());
    expect(titulos).toEqual([TEXTOS.tituloJourney, TEXTOS.estrategiaConversacion]);
    expect(subtitulos).toEqual([TEXTOS.subtituloJourney, TEXTOS.subtituloEstrategia]);
  });

  it('cierra con el aviso «Muy pronto…»', () => {
    expect(pintar().textContent).toContain('Muy pronto traeremos para ti más herramientas de acompañamiento.');
  });
});
