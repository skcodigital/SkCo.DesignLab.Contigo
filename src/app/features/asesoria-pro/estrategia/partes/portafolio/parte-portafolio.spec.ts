import { Component, input, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { Grafica } from '@features/monitor/components/comunes/grafica/grafica';
import { DesempenoFondo } from '../../piezas/detalle-fondo/desempeno/desempeno-fondo';
import { DetalleFondo } from '../../piezas/detalle-fondo/detalle-fondo';
import { EstrategiaStore } from '../../state/estrategia.store';
import { PartePortafolio } from './parte-portafolio';

/** ECharts necesita canvas: la gráfica del detalle del portafolio se reemplaza por una vacía con las mismas entradas */
@Component({ selector: 'nc-mon-grafica', template: '' })
class GraficaFalsa {
  readonly opciones = input<unknown>();
  readonly reemplazar = input(true);
  readonly lista = output<unknown>();
}

describe('PartePortafolio · cómo está invertido y qué merece revisión', () => {
  let store: EstrategiaStore;

  const pintar = async () => {
    const f = TestBed.createComponent(PartePortafolio);
    f.detectChanges();
    await f.whenStable();
    return f;
  };
  const texto = (el: HTMLElement) => el.textContent?.replace(/\s+/g, ' ') ?? '';
  const titulos = (el: HTMLElement) =>
    [...el.querySelectorAll('h2')].map((h) => h.textContent?.trim());
  const radio = (el: HTMLElement, nombre: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('[role="radio"]')].find(
      (b) => b.textContent?.trim() === nombre,
    )!;

  beforeEach(() => {
    localStorage.clear();
    // El detalle del fondo enlaza al Monitor con routerLink
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    TestBed.overrideComponent(DesempenoFondo, {
      remove: { imports: [Grafica] },
      add: { imports: [GraficaFalsa] },
    });
    store = TestBed.inject(EstrategiaStore);
    store.reiniciar();
    store.crearMision('revision-periodica');
  });
  afterEach(() => document.querySelectorAll('.dfo-velo').forEach((v) => v.remove()));

  it('las cuatro secciones, en el orden de WN, con los contratos de la misión', async () => {
    const el = (await pintar()).nativeElement as HTMLElement;
    expect(titulos(el)).toEqual([
      'En qué está invertido tu contrato Mi ahorro',
      'Concentraciones',
      'Desempeño de los portafolios de tu cliente en los últimos 12 meses',
      'El mercado que lo toca',
    ]);
    expect(texto(el)).toContain('Portafolio más grande:');
    expect(texto(el)).toContain('Relación por exposición, no causa');
    const enlace = el.querySelector<HTMLAnchorElement>('a[target="_blank"]');
    expect(enlace?.textContent?.trim()).toBe('Analizar en el Monitor');
    expect(enlace?.getAttribute('href')).toMatch(/\/ficha\/monitor$/);
  });

  it('la vista de la composición y el periodo de «Cómo le fue» cambian lo que se ve', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    // «Por portafolio» va primero y abre por defecto
    expect(radio(el, 'Por portafolio').getAttribute('aria-checked')).toBe('true');
    expect(texto(el)).toContain('El saldo de cada portafolio, sumado en los contratos elegidos.');
    radio(el, 'Clase de activo').click();
    f.detectChanges();
    expect(radio(el, 'Clase de activo').getAttribute('aria-checked')).toBe('true');
    radio(el, '3 m').click();
    f.detectChanges();
    expect(titulos(el)).toContain('Desempeño de los portafolios de tu cliente en los últimos 3 meses');
  });

  it('tocar un portafolio de «Cómo le fue» abre su detalle en el mismo periodo', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    const fila = el.querySelector<HTMLTableRowElement>('tbody tr')!;
    const nombre = fila.querySelector('.es-clf-trunc')?.textContent?.trim();
    fila.click();
    f.detectChanges();
    const detalle = f.debugElement.query(By.directive(DetalleFondo))
      .componentInstance as DetalleFondo;
    expect(detalle.abierto()?.nombre).toBe(nombre);
    expect(detalle.abierto()?.periodo).toBe('12m');
  });

  it('muestra el contrato elegido en Situación: sin ninguno, lo dice', async () => {
    store.cambiarCliente({ ...store.cliente(), contratos: [] });
    const el = (await pintar()).nativeElement as HTMLElement;
    expect(texto(el)).toContain('No hay un contrato elegido.');
    expect(el.querySelectorAll('h2')).toHaveLength(0);
  });
});
