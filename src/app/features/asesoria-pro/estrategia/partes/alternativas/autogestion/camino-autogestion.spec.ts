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
    expect(el.querySelector('nc-es-monitor-estrategia')).toBeNull();

    tipos[0]!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const v = store.alternativas();
    expect(v.gestion).toBe('total');
    expect(Object.keys(v.propuesta).length).toBeGreaterThan(1);
    expect(suma(v.propuesta)).toBe(100);
    expect(Object.keys(v.nombres ?? {})).toEqual(Object.keys(v.propuesta));
    expect(el.textContent).not.toContain('Nueva distribución');
    expect(el.textContent).toContain('Monitor de la estrategia');
    expect(el.querySelectorAll('.me-chip').length).toBe(Object.keys(v.propuesta).length);
    expect(el.textContent).toContain('Suman 100 %');
    expect(el.textContent).not.toContain('Simulación para la conversación, no una recomendación');
  });

  it('gestión parcial pide el portafolio y la distribución arranca con todo en él', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), gestion: 'parcial', propuesta: {} });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('¿Qué portafolio rebalancea?');
    expect(el.querySelector('nc-es-monitor-estrategia')).toBeNull();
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
    expect(limpio(el.querySelector('.me-chip-n')!)).toBe(nombre);
  });

  it('el monitor agrega un portafolio en 0 %, reparte el resto al escribir un porcentaje y quita', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), gestion: 'aportes', propuesta: {} });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    const listo = async () => {
      f.detectChanges();
      await f.whenStable();
      f.detectChanges();
    };
    // Sin propuesta, arranca con los portafolios de hoy
    const deHoy = el.querySelectorAll('.me-chip').length;
    expect(deHoy).toBeGreaterThan(1);
    expect(el.textContent).toContain('Suman 100 %');

    const sel = el.querySelector<HTMLSelectElement>('.me-agregar select')!;
    sel.value = sel.options[1]!.value;
    sel.dispatchEvent(new Event('change'));
    await listo();
    boton(el, 'Agregar')!.click();
    await listo();
    const p = store.alternativas().propuesta;
    expect(Object.keys(p).length).toBe(deHoy + 1);
    expect(p[sel.options[1]?.value ?? Object.keys(p).at(-1)!] ?? p[Object.keys(p).at(-1)!]).toBe(0);
    expect(suma(p)).toBe(100);

    const nuevo = Object.keys(p).at(-1)!;
    const campos = el.querySelectorAll<HTMLInputElement>('.me-chip input[type="number"]');
    const campo = campos[campos.length - 1]!;
    campo.value = '40';
    campo.dispatchEvent(new Event('change'));
    await listo();
    expect(store.alternativas().propuesta[nuevo]).toBe(40);
    expect(suma(store.alternativas().propuesta)).toBe(100);

    boton(el, 'Repartir por igual')!.click();
    await listo();
    const iguales = Object.values(store.alternativas().propuesta);
    expect(Math.max(...iguales) - Math.min(...iguales)).toBeLessThanOrEqual(1);

    el.querySelectorAll<HTMLButtonElement>('.me-x')[0]!.click();
    await listo();
    expect(Object.keys(store.alternativas().propuesta).length).toBe(deHoy);
    expect(suma(store.alternativas().propuesta)).toBe(100);
  });

  it('el monitor cambia de periodo y muestra la tabla con las cifras del paso 2', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), gestion: 'total', propuesta: {} });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    radios(el, 'Tipo de gestión')[0]!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const periodo = radios(el, 'Periodo del monitor');
    expect(periodo.map((b) => limpio(b))).toEqual(['1 mes', '3 meses', '6 meses', '1 año', '3 años', '5 años', '10 años', 'Todo']);
    expect(periodo[4]!.getAttribute('aria-checked')).toBe('true');
    periodo[3]!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(radios(el, 'Periodo del monitor')[3]!.getAttribute('aria-checked')).toBe('true');
    const cols = [...el.querySelectorAll('.me-tabla thead th')].map((t) => limpio(t));
    expect(cols).toEqual(['Portafolio', 'Valor de la unidad', 'Saldo', 'Aportes', 'Retiros', 'Ganancia', 'TIR']);
    expect(el.querySelectorAll('.me-tabla tbody tr').length).toBeGreaterThan(0);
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
    expect(el.querySelector<HTMLInputElement>('.me-chip input[type="number"]')!.disabled).toBe(true);
    expect(el.querySelector('.me-agregar')).toBeNull();
    expect(el.querySelector('.me-x')).toBeNull();
  });
});
