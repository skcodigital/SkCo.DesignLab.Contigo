import { TestBed } from '@angular/core/testing';
import { EstrategiaStore } from '../../state/estrategia.store';
import { ParteAlternativas } from './parte-alternativas';

describe('ParteAlternativas', () => {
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

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [ParteAlternativas] });
    store = TestBed.inject(EstrategiaStore);
    store.reiniciar();
    store.crearMision('revision-periodica');
    store.ir('alternativas');
  });

  it('pinta el contexto (saldo voluntario y contratos) y los dos caminos sin elegir', async () => {
    const el = (await pintar()).nativeElement as HTMLElement;
    const ctx = el.querySelector('.pa-ctx')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    expect(ctx).toMatch(/^Sobre \$[\d.,]+ M voluntarios en \d+ contratos? marcados?$/);
    expect(el.querySelector('.pa-ctx b')?.textContent).toMatch(/^\$[\d.,]+ M$/);
    expect(el.textContent).toContain('¿Cómo quiere gestionar su inversión?');
    const caminos = radios(el, 'Camino');
    expect(caminos.map((b) => b.querySelector('.pa-camino-t')?.textContent?.trim())).toEqual([
      'Estrategia Invested de Skandia',
      'Autogestión',
    ]);
    expect(caminos.every((b) => b.getAttribute('aria-checked') === 'false')).toBe(true);
    expect(caminos.map((b) => b.querySelector('.pa-camino-b')?.textContent?.trim())).toEqual([
      'Elegir',
      'Elegir',
    ]);
  });

  it('elegir Invested lo guarda en el store, deja elegida la mezcla de su última RP y la compara con hoy', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    radios(el, 'Camino')[0]!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const v = store.alternativas();
    expect(v.camino).toBe('invested');
    // La mezcla de la Recomendación Profesional queda elegida, con su nombre para el resumen
    expect(v.mezcla).toBeTruthy();
    expect(v.nombres?.[v.mezcla!]).toBeTruthy();
    expect(el.textContent).toContain('Estrategia Invested de Skandia según su perfil');
    expect(el.textContent).toContain('Su última RP');
    const mezcla = radios(el, 'Mezcla Invested').find(
      (b) => b.getAttribute('aria-checked') === 'true',
    );
    expect(mezcla?.textContent).toContain(v.nombres?.[v.mezcla!]);
    // El resultado: aviso de simulación, composición, qué sale y qué entra, riesgo con el periodo
    expect(el.textContent).toContain('Simulación para la conversación, no una recomendación');
    expect(el.textContent).toContain('Composición por clase de activo');
    expect(el.textContent).toContain('Qué saldría y qué entraría');
    expect(el.textContent).toContain('Riesgo y comportamiento con datos pasados');
    expect(el.textContent).toContain('Ver los portafolios de');
  });

  it('el periodo de la simulación se guarda en el store', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), camino: 'invested' });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    const periodo = radios(el, 'Periodo');
    expect(periodo.map((b) => b.textContent?.trim())).toEqual(['1 año', '3 años', '5 años']);
    expect(periodo[1]!.getAttribute('aria-checked')).toBe('true');
    periodo[2]!.click();
    f.detectChanges();
    expect(store.alternativas().ventana).toBe('5a');
    expect(radios(el, 'Periodo')[2]!.getAttribute('aria-checked')).toBe('true');
  });

  it('elegir Autogestión lo guarda en el store y conserva los nombres ya guardados', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), nombres: { X: 'Otro' } });
    const f = await pintar();
    radios(f.nativeElement as HTMLElement, 'Camino')[1]!.click();
    f.detectChanges();
    expect(store.alternativas().camino).toBe('autogestion');
    expect(store.alternativas().nombres).toEqual({ X: 'Otro' });
    expect(radios(f.nativeElement as HTMLElement, 'Camino')[1]!.textContent).toContain('Elegido');
  });

  it('en solo lectura los caminos y las mezclas quedan deshabilitados', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), camino: 'invested' });
    store.registrarDecision({
      codigoDecision: 'mantener-estrategia',
      codigosPasos: [],
      fechaSeguimiento: null,
      notas: null,
    });
    const el = (await pintar()).nativeElement as HTMLElement;
    expect(store.soloLectura()).toBe(true);
    expect(radios(el, 'Camino').every((b) => b.disabled)).toBe(true);
    expect(radios(el, 'Mezcla Invested').every((b) => b.disabled)).toBe(true);
  });
});
