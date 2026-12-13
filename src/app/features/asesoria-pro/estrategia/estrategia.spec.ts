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

  it('lleva el panel «Prototipo»; en celular no tapa el chat de SAMI a pantalla completa', () => {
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
      'Prepara una conversación de inversión',
    );
    const pasos = [...el.querySelectorAll('.jw-pt')].map((p) => p.textContent?.trim());
    expect(pasos).toEqual(['Cliente', 'Portafolio', 'Alternativas', 'Conversación', 'Decisión']);
    expect(el.querySelector('.jw-eb')?.textContent?.trim()).toBe('Cliente');
    expect(el.querySelector('.jw-etapa .jw-h')?.textContent?.trim()).toBe(
      '¿Qué tiene y qué sabemos de sus necesidades?',
    );
    expect(store.completas().has('cliente')).toBe(true);
  });

  it('navegación libre: los pasos abren cualquier parte; «Atrás» y «Continuar» van a la vecina', () => {
    const f = pintar();
    const el = f.nativeElement as HTMLElement;
    expect(botones(el, 'Atrás').length).toBe(0);
    botones(el, 'Continuar')[0].click();
    f.detectChanges();
    expect(store.actual()).toBe('portafolio');
    // Salto directo a Conversación desde la barra de pasos
    [...el.querySelectorAll<HTMLButtonElement>('.jw-p')][3].click();
    f.detectChanges();
    expect(store.actual()).toBe('conversacion');
    botones(el, 'Atrás')[0].click();
    f.detectChanges();
    expect(store.actual()).toBe('alternativas');
  });

  it('Portafolio ofrece «Ver detalle», que abre el panel con la pestaña Mercado', () => {
    store.ir('portafolio');
    const f = pintar();
    const el = f.nativeElement as HTMLElement;
    botones(el, 'Ver detalle')[0].click();
    f.detectChanges();
    expect(el.querySelector('.jw-det [role="tab"]')?.textContent?.trim()).toBe('Mercado');
  });

  it('con la decisión registrada muestra el aviso de seguimiento, el candado y no ofrece «Continuar»', () => {
    store.registrarDecision({
      codigoDecision: 'sin-cambios',
      codigosPasos: [],
      fechaSeguimiento: null,
      notas: null,
    });
    store.ir('cliente');
    const el = pintar().nativeElement as HTMLElement;
    expect(el.querySelector('.jw-cierre-aviso')?.textContent).toContain(
      'Cierre registrado. El journey queda en seguimiento hasta el',
    );
    expect(el.querySelector('.jw-estado-conv')?.textContent).toContain('Cerrado · en seguimiento');
    expect(botones(el, 'Continuar').length).toBe(0);
  });

  it('«Salir» emite los segundos que estuvo abierto', () => {
    const f = pintar();
    let segundos: number | null = null;
    f.componentInstance.cerrar.subscribe((s) => (segundos = s));
    botones(f.nativeElement as HTMLElement, 'Salir')[0].click();
    expect(segundos).toBe(0);
  });

  it('SAMI recogido es el modo presentación: sin «Pregúntale a SAMI»; acoplado, lo ofrece y explica la parte', () => {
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
      '«Cliente» responde ¿Qué tiene y qué sabemos de sus necesidades? La misión, el patrimonio en Skandia, el perfil por contrato, la última Recomendación Profesional y lo que hay que confirmar con el cliente.',
    );
    expect(el.querySelectorAll('.smp-b--sami').length).toBe(store.mensajes().length);
  });
});
