import { TestBed } from '@angular/core/testing';
import { EstrategiaStore } from '../../state/estrategia.store';
import { ParteConversacion } from './parte-conversacion';

describe('ParteConversacion', () => {
  let store: EstrategiaStore;

  const pintar = async () => {
    const f = TestBed.createComponent(ParteConversacion);
    f.detectChanges();
    await f.whenStable();
    return f;
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [ParteConversacion] });
    store = TestBed.inject(EstrategiaStore);
    store.reiniciar();
    store.crearMision('revision-periodica');
    store.ir('conversacion');
  });

  it('pinta las claves agrupadas por tipo, con su etiqueta y su fuente, y las notas', async () => {
    const el = (await pintar()).nativeElement as HTMLElement;
    expect(el.textContent).toContain('Claves para la conversación');
    expect(el.textContent).toContain('Tus notas para la conversación');
    const tipos = [...el.querySelectorAll('.cv-tipo')].map((h) => h.textContent?.trim());
    expect(tipos).toContain('Riesgos y restricciones');
    expect(tipos).toContain('Preguntas para validar');
    // La de la rentabilidad pasada siempre está: es una interpretación de lo marcado en el journey
    const pasada = [...el.querySelectorAll('.cv-clave')].find((li) =>
      li.textContent?.includes('La rentabilidad pasada no garantiza'),
    );
    expect(pasada?.textContent).toContain('Interpretación');
    expect(pasada?.textContent).toContain('Lo marcado en este journey');
    expect(el.querySelector('textarea')?.getAttribute('aria-label')).toBe(
      'Notas para la conversación',
    );
  });

  it('marcar una clave la lleva a la conversación; marcarla de nuevo la quita', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    const boton = el.querySelector<HTMLButtonElement>('.cv-marca')!;
    expect(boton.getAttribute('aria-pressed')).toBe('false');
    expect(boton.getAttribute('aria-label')).toMatch(/^Llevar a la conversación: /);
    boton.click();
    f.detectChanges();
    expect(store.conversacion().usadas.length).toBe(1);
    expect(el.querySelector('.cv-marca')?.getAttribute('aria-pressed')).toBe('true');
    el.querySelector<HTMLButtonElement>('.cv-marca')!.click();
    f.detectChanges();
    expect(store.conversacion().usadas).toEqual([]);
  });

  it('las notas quedan en el store (hasta 1200 caracteres)', async () => {
    const f = await pintar();
    const area = (f.nativeElement as HTMLElement).querySelector('textarea')!;
    area.value = 'x'.repeat(1300);
    area.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(store.conversacion().notas.length).toBe(1200);
  });

  it('lo elegido en Alternativas aparece como alternativa para evaluar', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), camino: 'invested', mezcla: null });
    const el = (await pintar()).nativeElement as HTMLElement;
    expect(el.textContent).toContain('Alternativas para evaluar');
    expect(el.textContent).toContain('Evaluar con el cliente: Estrategia Invested de Skandia.');
  });

  it('con la decisión registrada todo queda deshabilitado', async () => {
    store.registrarDecision({
      codigoDecision: 'mantener-estrategia',
      codigosPasos: [],
      fechaSeguimiento: null,
      notas: null,
    });
    const el = (await pintar()).nativeElement as HTMLElement;
    const botones = [...el.querySelectorAll<HTMLButtonElement>('.cv-marca')];
    expect(botones.length).toBeGreaterThan(0);
    expect(botones.every((b) => b.disabled)).toBe(true);
    expect(el.querySelector('textarea')?.disabled).toBe(true);
  });
});
