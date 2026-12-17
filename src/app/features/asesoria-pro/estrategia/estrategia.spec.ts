import { TestBed } from '@angular/core/testing';
import { Estrategia } from './estrategia';
import { EstrategiaStore } from './state/estrategia.store';

/** El ancho de la pantalla para EstrategiaUiStore (otras pruebas dejan un matchMedia de celular en el entorno) */
const pantalla = (escritorio: boolean) =>
  ((q: string) => ({
    matches: escritorio,
    media: q,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;

describe('Estrategia · marco del journey', () => {
  let store: EstrategiaStore;

  const pintar = () => {
    const f = TestBed.createComponent(Estrategia);
    f.detectChanges();
    return f;
  };
  const botones = (el: HTMLElement, texto: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].filter((b) =>
      b.textContent?.includes(texto),
    );

  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('matchMedia', pantalla(true));
    store = TestBed.inject(EstrategiaStore);
    store.crearMision('revision-periodica');
  });

  afterEach(() => vi.unstubAllGlobals());

  // En pausa mientras SAMI está oculto (conSami = false en estrategia.ts, 16-dic-2026)
  it.skip('lleva el panel «Prototipo»; en celular no tapa el chat de SAMI a pantalla completa', () => {
    let el = pintar().nativeElement as HTMLElement;
    expect(el.querySelector('nc-prototipo-estrategia .pr-boton')).not.toBeNull();

    TestBed.resetTestingModule();
    vi.stubGlobal('matchMedia', pantalla(false));
    localStorage.clear();
    TestBed.inject(EstrategiaStore).crearMision('revision-periodica');
    const f = pintar();
    el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.pr-boton')).not.toBeNull();
    el.querySelector<HTMLButtonElement>('.smr-abrir')!.click();
    f.detectChanges();
    expect(el.querySelector('.es-sami--abierto')).not.toBeNull();
    expect(el.querySelector('.pr-boton')).toBeNull();
  });

  it('encabezado con el journey y el cliente, el título y los cinco pasos; abre en Cliente y la marca como vista', () => {
    const el = pintar().nativeElement as HTMLElement;
    expect(el.querySelector('.jm-tit')?.textContent).toContain(
      'Revisión de estrategia de inversión · ',
    );
    expect(el.querySelector('.jw-intro')?.textContent).toContain(
      'Acompaña a tu cliente a crear su estrategia de inversión en Multifund',
    );
    const pasos = [...el.querySelectorAll('.jw-pt')].map((p) => p.textContent?.trim());
    // «Conversación» está oculta (PARTES_OCULTAS)
    expect(pasos).toEqual(['Situación', 'Composición y desempeño', 'Armar estrategia', 'Cierre']);
    expect(el.querySelector('.jw-eb')?.textContent?.trim()).toBe('Situación');
    expect(el.querySelector('.jw-etapa .jw-h')?.textContent?.trim()).toBe(
      '¿Sobre qué contrato vamos a revisar la estrategia?',
    );
    // Viene marcado el motivo de la misión
    expect(el.querySelector('.jw-chips [aria-pressed="true"]')?.textContent?.trim()).toBe('Revisión periódica de la estrategia');
    expect(store.completas().has('situacion')).toBe(true);
  });

  it('navegación libre: los pasos abren cualquier parte; «Atrás» y «Continuar» van a la vecina', () => {
    const f = pintar();
    const el = f.nativeElement as HTMLElement;
    expect(botones(el, 'Atrás').length).toBe(0);
    botones(el, 'Continuar')[0].click();
    f.detectChanges();
    expect(store.actual()).toBe('portafolio');
    // Salto directo a Armar estrategia desde la barra de pasos (Conversación está oculta)
    [...el.querySelectorAll<HTMLButtonElement>('.jw-p')][2].click();
    f.detectChanges();
    expect(store.actual()).toBe('alternativas');
    botones(el, 'Atrás')[0].click();
    f.detectChanges();
    expect(store.actual()).toBe('portafolio');
  });

  it('Portafolio ofrece «Ver detalle del mercado», que abre el panel con la pestaña Mercado', () => {
    store.ir('portafolio');
    const f = pintar();
    const el = f.nativeElement as HTMLElement;
    botones(el, 'Ver detalle del mercado')[0].click();
    f.detectChanges();
    expect(el.querySelector('.jw-det [role="tab"]')?.textContent?.trim()).toBe('Mercado');
  });

  it('con la decisión registrada muestra el aviso de seguimiento, el candado y «Continuar» para recorrer las secciones', () => {
    store.registrarDecision({
      codigoDecision: 'sin-cambios',
      codigosPasos: [],
      fechaSeguimiento: null,
      notas: null,
    });
    store.ir('portafolio');
    const el = pintar().nativeElement as HTMLElement;
    expect(el.querySelector('.jw-cierre-aviso')?.textContent).toContain(
      'Cierre registrado. El journey queda en seguimiento hasta el',
    );
    expect(el.querySelector('.jw-estado-conv')?.textContent).toContain('Cerrado · en seguimiento');
    expect(botones(el, 'Continuar').length).toBe(1);
  });

  it('registrar el Cierre abre la modal de éxito; «Calificar experiencia» sale y pide la encuesta', () => {
    const f = pintar();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('#pp-cierre-tit')).toBeNull();
    store.registrarDecision({ codigoDecision: 'mantener-estrategia', codigosPasos: [], fechaSeguimiento: null, notas: null });
    f.detectChanges();
    expect(el.querySelector('#pp-cierre-tit')?.textContent).toContain('Gracias a tu acompañamiento');
    let cerro = 0;
    let califico = 0;
    f.componentInstance.cerrar.subscribe(() => cerro++);
    f.componentInstance.calificar.subscribe(() => califico++);
    botones(el, 'Calificar experiencia').at(-1)!.click();
    f.detectChanges();
    expect(califico).toBe(1);
    expect(cerro).toBe(1);
  });

  it('reabrir una conversación ya cerrada no vuelve a mostrar la modal de éxito', () => {
    store.registrarDecision({ codigoDecision: 'mantener-estrategia', codigosPasos: [], fechaSeguimiento: null, notas: null });
    const el = pintar().nativeElement as HTMLElement;
    expect(el.querySelector('#pp-cierre-tit')).toBeNull();
  });

  it('«Salir» emite los segundos que estuvo abierto', () => {
    const f = pintar();
    let segundos: number | null = null;
    f.componentInstance.cerrar.subscribe((s) => (segundos = s));
    botones(f.nativeElement as HTMLElement, 'Salir')[0].click();
    expect(segundos).toBe(0);
  });

  // En pausa mientras SAMI está oculto (conSami = false en estrategia.ts, 16-dic-2026)
  it.skip('SAMI recogido es el modo presentación: sin «Pregúntale a SAMI»; acoplado, lo ofrece y explica la parte', () => {
    let el = pintar().nativeElement as HTMLElement;
    expect(el.querySelector('.es-sami nc-sami-riel')).not.toBeNull();
    expect(botones(el, 'Pregúntale a SAMI').length).toBe(0);

    localStorage.setItem('nc-estrategia-sami', 'acoplado');
    const f = pintar();
    el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.es-sami.es-sami--abierto nc-sami-panel')).not.toBeNull();
    botones(el, 'Pregúntale a SAMI')[0].click();
    f.detectChanges();
    const ultimo = store.mensajes().at(-1);
    expect(ultimo?.rol).toBe('sami');
    expect(ultimo?.texto).toBe(
      '«Situación» responde ¿Sobre qué contrato vamos a revisar la estrategia? El contrato de Multifund sobre el que va la estrategia y el motivo de la revisión.',
    );
    expect(el.querySelectorAll('.smp-b--sami').length).toBe(store.mensajes().length);
  });
});
