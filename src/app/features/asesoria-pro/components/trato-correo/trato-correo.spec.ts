import { TestBed } from '@angular/core/testing';
import { TratoCorreoStore } from '../../state/trato-correo.store';
import { TratoCorreo } from './trato-correo';

describe('TratoCorreo', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [TratoCorreo] });
  });

  const pintar = (deshabilitado = false) => {
    const f = TestBed.createComponent(TratoCorreo);
    f.componentRef.setInput('deshabilitado', deshabilitado);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    return { f, el, radios: [...el.querySelectorAll<HTMLButtonElement>('[role=radio]')] };
  };

  it('es un grupo de opciones con su etiqueta, Usted marcada y enfocable', () => {
    const { el, radios } = pintar();
    const grupo = el.querySelector('[role=radiogroup]')!;
    const etiqueta = el.querySelector(`#${grupo.getAttribute('aria-labelledby')}`);
    expect(etiqueta?.textContent).toBe('En el correo, trata al cliente de');
    expect(radios.map((r) => [r.textContent, r.getAttribute('aria-checked'), r.tabIndex])).toEqual([
      ['Usted', 'true', 0],
      ['Tú', 'false', -1],
    ]);
  });

  it('con clic o con las flechas cambia el trato', () => {
    const { f, el, radios } = pintar();
    const store = TestBed.inject(TratoCorreoStore);
    radios[1].click();
    f.detectChanges();
    expect(store.trato()).toBe('tu');
    expect(radios[1].getAttribute('aria-checked')).toBe('true');
    el.querySelector('[role=radiogroup]')!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    f.detectChanges();
    expect(store.trato()).toBe('usted');
    expect(document.activeElement === radios[0] || !document.body.contains(radios[0])).toBe(true);
  });

  it('deshabilitado no cambia', () => {
    const { f, radios } = pintar(true);
    expect(radios.every((r) => r.disabled)).toBe(true);
    radios[1].click();
    f.detectChanges();
    expect(TestBed.inject(TratoCorreoStore).trato()).toBe('usted');
  });
});
