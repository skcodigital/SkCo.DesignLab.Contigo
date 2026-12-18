import { TestBed } from '@angular/core/testing';
import type { SerieGrafica } from '../../../logica/estrategia/grafica-desempeno';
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

  describe('marcas de aportes y retiros', () => {
    const pintar = async (filas: readonly SerieGrafica[]) => {
      const f = TestBed.createComponent(GraficaDesempeno);
      // jsdom no mide: la gráfica toma 800 px
      Object.defineProperty(f.nativeElement, 'clientWidth', { value: 800 });
      f.componentRef.setInput('filas', filas);
      f.detectChanges();
      await f.whenStable();
      f.detectChanges();
      return { f, el: f.nativeElement as HTMLElement };
    };
    const filas12m = () => TestBed.inject(DatosEstrategia).desempeno(['100007012618'], '12m').filas;
    const marcas = (el: HTMLElement) => [...el.querySelectorAll<SVGCircleElement>('.gd-toque')];

    it('cada línea lleva sus marcas; con muchas son puntos y se encienden o apagan por tipo', async () => {
      const { f, el } = await pintar(filas12m());
      const todas = marcas(el);
      expect(todas.length).toBeGreaterThan(24);
      // Más de 24 marcas: puntos pequeños, sin flecha
      expect(el.querySelector('.gd-marca svg')).toBeNull();
      expect(el.querySelector('.gd-marcar')?.textContent).toContain('Marcar en la gráfica');
      expect(el.querySelector('.gd-nota')?.textContent).toContain(
        'Las marcas son los aportes y retiros del periodo: no mueven la línea.',
      );
      const aportes = el.querySelector<HTMLButtonElement>('[aria-label="Marcar aportes"]')!;
      aportes.click();
      f.detectChanges();
      expect(aportes.getAttribute('aria-pressed')).toBe('false');
      expect(marcas(el).every((m) => m.getAttribute('aria-label')!.startsWith('Retiro del '))).toBe(
        true,
      );
      expect(marcas(el).length).toBeGreaterThan(0);
    });

    it('con pocas marcas van con su flecha, como en el Monitor', async () => {
      const { f, el } = await pintar(filas12m());
      // Se deja un solo portafolio a la vista
      [...el.querySelectorAll<HTMLButtonElement>('.gd-ley button')]
        .slice(1)
        .forEach((b) => b.click());
      f.detectChanges();
      expect(marcas(el).length).toBeLessThanOrEqual(24);
      expect(el.querySelectorAll('.gd-marca svg').length).toBe(marcas(el).length);
    });

    it('al tocar una marca sale una burbuja con el detalle; una a la vez; se cierra con Esc, × o tocando fuera', async () => {
      const { f, el } = await pintar(filas12m());
      const aporte = marcas(el).find((m) => m.getAttribute('aria-label')!.startsWith('Aporte'))!;
      aporte.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      f.detectChanges();
      await f.whenStable();
      let burbuja = el.querySelector<HTMLElement>('.gd-bur')!;
      expect(burbuja.getAttribute('role')).toBe('dialog');
      expect(burbuja.getAttribute('aria-label')).toBe('Detalle del movimiento');
      expect(burbuja.textContent).toMatch(/Aporte · /);
      expect(burbuja.textContent).toContain('Compró en este portafolio');
      expect(burbuja.textContent).toContain('unidades a');
      expect(burbuja.textContent).toContain('y además compró:');
      expect(document.activeElement).toBe(burbuja);
      // Otra marca: cambia la burbuja, nunca hay dos
      const retiro = marcas(el).find((m) => m.getAttribute('aria-label')!.startsWith('Retiro'))!;
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      retiro.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      f.detectChanges();
      expect(el.querySelectorAll('.gd-bur')).toHaveLength(1);
      expect(el.querySelector('.gd-bur')!.textContent).toContain('Vendió de este portafolio');
      // Esc
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      f.detectChanges();
      expect(el.querySelector('.gd-bur')).toBeNull();
      // ×
      aporte.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      f.detectChanges();
      el.querySelector<HTMLButtonElement>('.gd-bur-x')!.click();
      f.detectChanges();
      expect(el.querySelector('.gd-bur')).toBeNull();
      // Tocar fuera
      aporte.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      f.detectChanges();
      burbuja = el.querySelector<HTMLElement>('.gd-bur')!;
      burbuja.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      f.detectChanges();
      expect(el.querySelector('.gd-bur')).not.toBeNull();
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      f.detectChanges();
      expect(el.querySelector('.gd-bur')).toBeNull();
    });

    it('con la burbuja abierta no se dibuja el tooltip; sin ella, el tooltip dice lo que se movió ese día', async () => {
      const { f, el } = await pintar(filas12m());
      const aporte = marcas(el).find((m) => m.getAttribute('aria-label')!.startsWith('Aporte'))!;
      const svg = el.querySelector('svg.gd-svg')!;
      svg.dispatchEvent(
        new PointerEvent('pointermove', {
          clientX: Number(aporte.getAttribute('cx')),
          clientY: Number(aporte.getAttribute('cy')),
        }),
      );
      f.detectChanges();
      expect(el.querySelector('.gd-tip')?.textContent).toMatch(/Aporte · .*\$/);
      aporte.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      f.detectChanges();
      expect(el.querySelector('.gd-tip')).toBeNull();
      expect(el.querySelector('.gd-cursor')).not.toBeNull();
    });

    it('sin movimientos (como en el monitor de la estrategia) no hay marcas ni interruptores', async () => {
      const sin = filas12m().map(({ movimientos: _m, ...f }) => f);
      const { el } = await pintar(sin);
      expect(marcas(el)).toHaveLength(0);
      expect(el.querySelector('.gd-marcar')).toBeNull();
      expect(el.querySelector('.gd-nota')?.textContent).not.toContain('Las marcas');
    });
  });
});
