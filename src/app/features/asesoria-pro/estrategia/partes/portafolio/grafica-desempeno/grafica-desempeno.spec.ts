import { TestBed } from '@angular/core/testing';
import { DatosEstrategia } from '../../../state/datos-estrategia';
import { GraficaDesempeno } from './grafica-desempeno';

describe('GraficaDesempeno', () => {
  it('una línea por portafolio y la leyenda muestra u oculta cada uno (siempre queda uno)', async () => {
    const filas = TestBed.inject(DatosEstrategia).desempeno(['100007012618'], '12m').filas;
    expect(filas.length).toBeGreaterThan(1);
    const f = TestBed.createComponent(GraficaDesempeno);
    f.componentRef.setInput('filas', filas);
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const botones = [...el.querySelectorAll<HTMLButtonElement>('.gd-ley button')];
    expect(botones).toHaveLength(filas.length);
    expect(el.textContent).toContain('Valor de la unidad en base 100');
    botones[0]!.click();
    f.detectChanges();
    expect(botones[0]!.getAttribute('aria-pressed')).toBe('false');
    // Ocultar todos menos uno: el último no se deja ocultar
    botones.slice(1).forEach((b) => b.click());
    f.detectChanges();
    expect(botones.filter((b) => b.getAttribute('aria-pressed') === 'true')).toHaveLength(1);
  });
});
