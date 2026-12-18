import { TestBed } from '@angular/core/testing';
import { CasosEstrategia } from '../../state/casos-estrategia';
import { EstrategiaUiStore } from '../../state/estrategia-ui.store';
import { EstrategiaStore } from '../../state/estrategia.store';
import { PrototipoEstrategia } from './prototipo-estrategia';

describe('PrototipoEstrategia', () => {
  let store: EstrategiaStore;

  const pintar = async () => {
    const f = TestBed.createComponent(PrototipoEstrategia);
    f.detectChanges();
    await f.whenStable();
    return { f, el: f.nativeElement as HTMLElement };
  };
  const boton = (el: HTMLElement, texto: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes(texto),
    )!;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [EstrategiaUiStore] });
    store = TestBed.inject(EstrategiaStore);
    store.crearMision('concentracion');
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('empieza recogido; abierto lista los casos con el actual marcado y se recuerda en la sesión', async () => {
    const { f, el } = await pintar();
    expect(el.querySelector('.pr-panel')).toBeNull();
    boton(el, 'Prototipo').click();
    f.detectChanges();
    expect(sessionStorage.getItem('nc-estrategia-prototipo')).toBe('si');
    expect(el.querySelector('.pr-titulo')?.textContent).toContain('Prototipo de diseño');
    expect(el.textContent).toContain('Casos y cifras ficticios. Nada sale de este equipo.');
    const casos = [...el.querySelectorAll<HTMLButtonElement>('.pr-caso')];
    expect(casos.length).toBe(5);
    expect(casos.filter((b) => b.getAttribute('aria-pressed') === 'true').length).toBe(1);
    expect(casos[0].getAttribute('aria-pressed')).toBe('true');
    (el.querySelector('[aria-label="Recoger el panel"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(el.querySelector('.pr-panel')).toBeNull();
    expect(sessionStorage.getItem('nc-estrategia-prototipo')).toBe('no');
  });

  it('otro caso empieza la conversación de nuevo, en Cliente y con el mismo motivo', async () => {
    sessionStorage.setItem('nc-estrategia-prototipo', 'si');
    store.ir('portafolio');
    const antes = store.mision()!.id;
    const { f, el } = await pintar();
    boton(el, 'Sin Recomendación Profesional').click();
    f.detectChanges();
    expect(TestBed.inject(CasosEstrategia).caso()).toBe('sin-rp');
    expect(store.conversaciones().length).toBe(1);
    expect(store.mision()!.id).not.toBe(antes);
    expect(store.mision()!.motivo).toBe('concentracion');
    expect(store.actual()).toBe('situacion');
    // SAMI ya publicó lo suyo para Cliente
    expect(store.mensajes().length).toBeGreaterThan(0);
    const marcado = el.querySelector('.pr-caso[aria-pressed="true"]');
    expect(marcado?.textContent).toContain('Sin Recomendación Profesional');
    // El caso actual no reinicia nada
    const id = store.mision()!.id;
    boton(el, 'Sin Recomendación Profesional').click();
    expect(store.mision()!.id).toBe(id);
  });

  it('prende las demoras y empieza de nuevo', async () => {
    sessionStorage.setItem('nc-estrategia-prototipo', 'si');
    const { f, el } = await pintar();
    const sw = el.querySelector<HTMLButtonElement>('[role="switch"]')!;
    expect(sw.getAttribute('aria-checked')).toBe('false');
    sw.click();
    f.detectChanges();
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(TestBed.inject(CasosEstrategia).demoras()).toBe(true);
    expect(el.textContent).toContain('Cada parte dice qué está consultando mientras llega.');
    const antes = store.mision()!.id;
    boton(el, 'Empezar de nuevo').click();
    expect(store.mision()!.id).not.toBe(antes);
    sw.click();
  });
});
