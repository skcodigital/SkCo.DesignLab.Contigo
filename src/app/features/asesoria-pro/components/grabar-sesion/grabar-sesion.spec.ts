import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { claveSesion, SesionGrabadaStore } from '../../state/sesion-grabada.store';
import { SEGUNDOS_POR_PARTE } from '../../utils/sesion-grabada';
import { GrabarSesion } from './grabar-sesion';

describe('GrabarSesion', () => {
  const clave = claveSesion('estrategia', 7);
  let store: SesionGrabadaStore;

  const pintar = (soloLectura = false) => {
    const f = TestBed.createComponent(GrabarSesion);
    f.componentRef.setInput('clave', clave);
    f.componentRef.setInput('soloLectura', soloLectura);
    f.detectChanges();
    return f;
  };
  const boton = (el: HTMLElement, texto: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes(texto),
    );
  const avanzar = (f: ComponentFixture<GrabarSesion>, ms: number) => {
    vi.advanceTimersByTime(ms);
    f.detectChanges();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    store = TestBed.inject(SesionGrabadaStore);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('pide la autorización y el tipo de reunión antes de grabar; luego graba con reloj, pausa y detener', () => {
    const f = pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Grabar sesión')!.click();
    f.detectChanges();
    const dialogo = el.querySelector('[role=dialog]')!;
    expect(dialogo.textContent).toContain('Grabar la sesión');
    expect(dialogo.textContent).toContain('Le informé al cliente y autorizó grabar esta sesión');
    expect(dialogo.textContent).toContain('¿Cómo es la reunión?');
    const empezar = boton(el, 'Empezar a grabar')!;
    expect(empezar.disabled).toBe(true);
    dialogo.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
    f.detectChanges();
    expect(empezar.disabled).toBe(true);
    dialogo.querySelectorAll<HTMLInputElement>('input[type=radio]')[1]!.click();
    f.detectChanges();
    expect(empezar.disabled).toBe(false);
    empezar.click();
    f.detectChanges();
    expect(el.querySelector('[role=dialog]')).toBeNull();
    expect(el.textContent).toContain('Esperando permisos…');

    avanzar(f, 1000);
    expect(el.querySelector('.gs-grab')?.textContent).toContain('Grabando');
    avanzar(f, SEGUNDOS_POR_PARTE * 1000 * 2);
    expect(store.de(clave).segmentos.length).toBe(2);
    expect(el.querySelector('.gs-tiempo')?.textContent).toBe('00:10');

    boton(el, 'Pausar')!.click();
    f.detectChanges();
    expect(el.querySelector('.gs-estado')?.textContent).toBe('En pausa');
    avanzar(f, 5000);
    expect(el.querySelector('.gs-tiempo')?.textContent).toBe('00:10');

    boton(el, 'Detener')!.click();
    f.detectChanges();
    expect(el.textContent).toContain('Transcribiendo lo que falta…');
    avanzar(f, 2000);
    expect(boton(el, 'Seguir grabando')).toBeTruthy();
    expect(boton(el, 'Ver transcripción')).toBeTruthy();
  });

  it('el panel muestra lo transcrito con quién habla y resume con IA solo lo transcrito', () => {
    store.empezar(clave, 'virtual');
    store.permisos(clave);
    store.tic(clave, SEGUNDOS_POR_PARTE * 1000 * 6);
    store.pausar(clave);
    const f = pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Ver transcripción')!.click();
    f.detectChanges();
    const panel = el.querySelector<HTMLElement>('.pt')!;
    expect(panel.textContent).toContain('Transcripción de la sesión');
    expect(panel.querySelector('.pt-sub')?.textContent).toBe(
      'Reunión virtual · 00:30 grabados · en pausa',
    );
    expect(panel.querySelectorAll('.pt-seg').length).toBe(6);
    expect(panel.querySelector('.pt-quien--cliente')?.textContent).toBe('Cliente');
    expect(panel.textContent).toContain('Grabada con autorización del cliente · Ley 1581 de 2012');

    boton(panel, 'Resumen con IA')!.click();
    f.detectChanges();
    expect(panel.textContent).toContain('El resumen lo hace el Azure OpenAI de Skandia');
    boton(panel, 'Resumir con IA')!.click();
    f.detectChanges();
    expect(panel.textContent).toContain('Resumiendo con IA…');
    avanzar(f, 2000);
    const secciones = [...panel.querySelectorAll('.pt-sec h5')].map((h) => h.textContent?.trim());
    expect(secciones).toEqual([
      'Lo que se habló',
      'Lo que se decidió',
      'Recomendación Profesional',
      'Próximos pasos',
      'Alertas',
    ]);
    // Con seis partes aún no se habló de próximos pasos ni de alertas
    expect(panel.textContent).toContain('No se mencionó en la sesión.');
    expect(panel.textContent).toContain('revísalo antes de usarlo con el cliente');
  });

  it('en solo lectura no se graba: sin transcripción no hay control, con ella solo se ve', () => {
    const f = pintar(true);
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.gs')).toBeNull();
    store.empezar(clave, 'presencial');
    store.permisos(clave);
    store.tic(clave, SEGUNDOS_POR_PARTE * 1000);
    store.detener(clave);
    store.terminar(clave);
    f.detectChanges();
    expect(boton(el, 'Ver transcripción')).toBeTruthy();
    expect(boton(el, 'Seguir grabando')).toBeUndefined();
  });

  it('al salir del journey la grabación se detiene y avisa al volver', () => {
    const f = pintar();
    store.empezar(clave, 'presencial');
    f.detectChanges();
    avanzar(f, 1000);
    avanzar(f, SEGUNDOS_POR_PARTE * 1000 + 500);
    f.destroy();
    expect(store.de(clave).fase).toBe('detenida');
    const otra = pintar();
    expect(
      (otra.nativeElement as HTMLElement).querySelector('[role=alert]')?.textContent,
    ).toContain('La grabación se detuvo al salir del journey');
  });
});
