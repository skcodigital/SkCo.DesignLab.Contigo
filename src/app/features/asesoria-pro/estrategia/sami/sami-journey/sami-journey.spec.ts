import { TestBed } from '@angular/core/testing';
import { EstrategiaUiStore } from '../../state/estrategia-ui.store';
import { EstrategiaStore } from '../../state/estrategia.store';
import { ASOMO_MS, SamiJourney } from './sami-journey';

/** El ancho de la pantalla para EstrategiaUiStore (otras pruebas dejan un matchMedia de celular en el entorno) */
const pantalla = (escritorio: boolean) =>
  ((q: string) => ({
    matches: escritorio,
    media: q,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;

describe('SamiJourney · SAMI en el journey', () => {
  let store: EstrategiaStore;

  const pintar = () => {
    const f = TestBed.createComponent(SamiJourney);
    f.detectChanges();
    return f;
  };

  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('matchMedia', pantalla(true));
    TestBed.configureTestingModule({ providers: [EstrategiaUiStore] });
    store = TestBed.inject(EstrategiaStore);
    store.crearMision('revision-periodica');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('arranca recogido en el riel; lo que SAMI publica después cuenta como nuevo y se asoma unos segundos', () => {
    vi.useFakeTimers();
    const f = pintar();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.smr')).not.toBeNull();
    expect(el.querySelector('.smr-insignia')).toBeNull();
    store.visitarActual();
    f.detectChanges();
    expect(el.querySelector('.smr-insignia')?.textContent?.trim()).toBe('1');
    expect(el.querySelector('.smr-avatar')?.getAttribute('aria-label')).toBe(
      'Mostrar a SAMI: 1 mensajes nuevos',
    );
    expect(el.querySelector('.smr-asomo-texto')?.textContent).toContain(
      'Empieza por lo que tiene en Skandia',
    );
    expect(el.querySelector('.smr-ver')?.textContent?.trim()).toBe('Ver en SAMI');
    vi.advanceTimersByTime(ASOMO_MS);
    f.detectChanges();
    expect(el.querySelector('.smr-asomo')).toBeNull();
    expect(el.querySelector('.smr-insignia')).not.toBeNull();
  });

  it('al desplegarlo muestra el hilo, lo nuevo queda visto y se recuerda acoplado', () => {
    store.visitarActual();
    const f = pintar();
    const el = f.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('.smr-avatar')?.click();
    f.detectChanges();
    expect(el.querySelector('.smp-titulo')?.textContent?.trim()).toBe(
      'SAMI · Copiloto de conversaciones',
    );
    expect(el.querySelector('.smp-journey')?.textContent?.trim()).toBe(
      'Revisión de estrategia de inversión',
    );
    expect(el.querySelector('.smp-doc')?.textContent?.trim()).toBe('· CC: 111111111');
    expect(el.querySelectorAll('.smp-b--sami')).toHaveLength(1);
    expect(el.querySelector('.smp-tag')?.textContent?.trim()).toBe('Dato');
    expect(localStorage.getItem('nc-estrategia-sami')).toBe('acoplado');
    // Recogido otra vez: lo que ya vio no cuenta como nuevo
    el.querySelector<HTMLButtonElement>('.smp-recoger')?.click();
    f.detectChanges();
    expect(el.querySelector('.smr-insignia')).toBeNull();
    expect(localStorage.getItem('nc-estrategia-sami')).toBe('recogido');
  });

  it('Alt+S lo recoge o lo despliega', () => {
    const f = pintar();
    const el = f.nativeElement as HTMLElement;
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', altKey: true }));
    f.detectChanges();
    expect(el.querySelector('.smp')).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', altKey: true }));
    f.detectChanges();
    expect(el.querySelector('.smr')).not.toBeNull();
  });

  it('las respuestas rápidas son las de la parte abierta; Enter envía lo escrito; cerrada solo queda el hilo', () => {
    localStorage.setItem('nc-estrategia-sami', 'acoplado');
    store.ir('alternativas');
    const f = pintar();
    const el = f.nativeElement as HTMLElement;
    const chips = [...el.querySelectorAll('.smp-chip')].map((c) => c.textContent?.trim());
    expect(chips).toEqual([
      '¿Qué muestra la gráfica?',
      '¿El portafolio está disponible en su plan?',
    ]);
    (el.querySelectorAll('.smp-chip')[1] as HTMLButtonElement).click();
    f.detectChanges();
    expect(el.querySelector('.smp-b--asesor')?.textContent?.trim()).toBe(
      '¿El portafolio está disponible en su plan?',
    );
    const campo = el.querySelector<HTMLTextAreaElement>('.smp-input')!;
    expect(el.querySelector<HTMLButtonElement>('.smp-enviar')?.disabled).toBe(true);
    campo.value = 'Hola SAMI';
    campo.dispatchEvent(new Event('input'));
    f.detectChanges();
    campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    f.detectChanges();
    expect(
      store
        .mensajes()
        .filter((m) => m.rol === 'asesor')
        .map((m) => m.texto),
    ).toEqual(['¿El portafolio está disponible en su plan?', 'Hola SAMI']);
    expect(campo.value).toBe('');
    store.registrarDecision({
      codigoDecision: 'mantener-estrategia',
      codigosPasos: [],
      fechaSeguimiento: null,
      notas: null,
    });
    f.detectChanges();
    expect(el.querySelector('.smp-pie')).toBeNull();
    expect(el.querySelectorAll('.smp-b').length).toBeGreaterThan(0);
  });
});
