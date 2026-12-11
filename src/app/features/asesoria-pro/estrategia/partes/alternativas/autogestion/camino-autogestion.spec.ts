import { Component, input, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Grafica } from '@features/monitor/components/comunes/grafica/grafica';
import { DesempenoFondo } from '../../../piezas/detalle-fondo/desempeno/desempeno-fondo';
import { EstrategiaStore } from '../../../state/estrategia.store';
import { ParteAlternativas } from '../parte-alternativas';

/** ECharts necesita canvas: la gráfica del detalle del portafolio se reemplaza por una vacía con las mismas entradas */
@Component({ selector: 'nc-mon-grafica', template: '' })
class GraficaFalsa {
  readonly opciones = input<unknown>();
  readonly reemplazar = input(true);
  readonly lista = output<unknown>();
}

describe('CaminoAutogestion', () => {
  let store: EstrategiaStore;

  const pintar = async () => {
    const f = TestBed.createComponent(ParteAlternativas);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  };
  const radios = (el: HTMLElement, grupo: string) => [
    ...el.querySelectorAll<HTMLButtonElement>(
      `[role="radiogroup"][aria-label="${grupo}"] [role="radio"]`,
    ),
  ];
  const boton = (el: HTMLElement, texto: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent?.replace(/\s+/g, ' ').trim() === texto,
    );
  const limpio = (el: Element) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const suma = (p: Record<string, number>) => Object.values(p).reduce((a, b) => a + b, 0);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [ParteAlternativas],
      providers: [provideRouter([])],
    });
    TestBed.overrideComponent(DesempenoFondo, {
      remove: { imports: [Grafica] },
      add: { imports: [GraficaFalsa] },
    });
    store = TestBed.inject(EstrategiaStore);
    store.reiniciar();
    store.crearMision('revision-periodica');
    store.ir('alternativas');
    store.cambiarAlternativas({ ...store.alternativas(), camino: 'autogestion' });
  });
  afterEach(() => document.querySelectorAll('.dfo-velo').forEach((v) => v.remove()));

  it('pinta los tres tipos de gestión sin elegir; gestión total arranca con lo de hoy y su resultado', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Tipo de gestión');
    const tipos = radios(el, 'Tipo de gestión');
    expect(tipos.map((b) => limpio(b.querySelector('.ag-tipo-n')!))).toEqual([
      'Gestión total',
      'Gestión parcial',
      'Gestión de aportes futuros',
    ]);
    expect(tipos.every((b) => b.getAttribute('aria-checked') === 'false')).toBe(true);
    expect(el.textContent).not.toContain('Nueva distribución');

    tipos[0]!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const v = store.alternativas();
    expect(v.gestion).toBe('total');
    expect(Object.keys(v.propuesta).length).toBeGreaterThan(1);
    expect(suma(v.propuesta)).toBe(100);
    expect(Object.keys(v.nombres ?? {})).toEqual(Object.keys(v.propuesta));
    expect(el.textContent).toContain('Nueva distribución de sus portafolios');
    expect(el.textContent).toContain('Suman 100 %');
    expect(el.textContent).toContain('Simulación para la conversación, no una recomendación');
  });

  it('gestión parcial pide el portafolio y la distribución arranca con todo en él', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), gestion: 'parcial', propuesta: {} });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('¿Qué portafolio rebalancea?');
    expect(el.textContent).not.toContain('Nueva distribución');
    const opcion = radios(el, 'Portafolio a rebalancear')[0]!;
    const nombre = limpio(opcion.querySelector('.ag-parcial-n')!);
    expect(limpio(opcion.querySelector('.ag-parcial-d')!)).toMatch(/^\$[\d.,]+ M · \d+ %$/);
    opcion.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const v = store.alternativas();
    expect(v.parcial).toBeTruthy();
    expect(v.propuesta).toEqual({ [v.parcial!]: 100 });
    expect(opcion.getAttribute('aria-checked')).toBe('true');
    expect(el.textContent).toContain(`Nueva distribución de ${nombre}`);
  });

  it('el constructor cambia un porcentaje, reparte en partes iguales y quita un portafolio', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), gestion: 'aportes', propuesta: {} });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Distribución de sus próximos aportes');
    // Agregar: el primero entra con 100 y el segundo con lo que falta (0)
    boton(el, 'Agregar')!.click();
    f.detectChanges();
    boton(el, 'Agregar')!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const ids = Object.keys(store.alternativas().propuesta);
    expect(ids.length).toBe(2);
    expect(suma(store.alternativas().propuesta)).toBe(100);

    const campo = el.querySelector<HTMLInputElement>('.cd-lista input[type="number"]')!;
    campo.value = '40';
    campo.dispatchEvent(new Event('input'));
    f.detectChanges();
    await f.whenStable();
    expect(store.alternativas().propuesta[ids[0]!]).toBe(40);
    expect(el.querySelector('.cd-suma')?.textContent).toContain('faltan');

    boton(el, 'Repartir en partes iguales')!.click();
    f.detectChanges();
    await f.whenStable();
    expect(Object.values(store.alternativas().propuesta)).toEqual([50, 50]);

    el.querySelector<HTMLButtonElement>('.cd-quitar')!.click();
    f.detectChanges();
    await f.whenStable();
    expect(Object.keys(store.alternativas().propuesta)).toEqual([ids[1]]);
  });

  it('el nombre de un portafolio abre su detalle', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), gestion: 'total', propuesta: {} });
    const f = await pintar();
    radios(f.nativeElement as HTMLElement, 'Tipo de gestión')[0]!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const detalle = (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.cd-lista nc-es-boton-detalle button',
    )!;
    const nombre = detalle.getAttribute('aria-label')!.replace('Ver el detalle de ', '');
    detalle.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const dialogo = document.querySelector('[role="dialog"]')!;
    expect(dialogo.querySelector('h2')?.textContent).toContain(nombre);
  });

  it('en solo lectura no se puede cambiar el tipo ni la lista', async () => {
    store.cambiarAlternativas({
      ...store.alternativas(),
      gestion: 'total',
      propuesta: { SKPRO2: 100 },
    });
    store.registrarDecision({
      codigoDecision: 'mantener-estrategia',
      codigosPasos: [],
      fechaSeguimiento: null,
      notas: null,
    });
    const el = (await pintar()).nativeElement as HTMLElement;
    expect(radios(el, 'Tipo de gestión').every((b) => b.disabled)).toBe(true);
    expect(el.querySelector<HTMLInputElement>('.cd-lista input[type="number"]')!.disabled).toBe(
      true,
    );
    expect(el.querySelector('.cd-agregar')).toBeNull();
    expect(boton(el, 'Calibrar')).toBeUndefined();
  });
});
