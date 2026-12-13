import { TestBed } from '@angular/core/testing';
import { AvisoStore } from '@core/state/aviso.store';
import { EstrategiaStore } from '../../state/estrategia.store';
import { ParteDecision } from './parte-decision';

describe('ParteDecision', () => {
  let store: EstrategiaStore;

  const pintar = async () => {
    const f = TestBed.createComponent(ParteDecision);
    f.detectChanges();
    await f.whenStable();
    return f;
  };
  const boton = (el: HTMLElement, texto: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes(texto),
    )!;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [ParteDecision] });
    store = TestBed.inject(EstrategiaStore);
    store.reiniciar();
    store.crearMision('revision-periodica');
    store.ir('decision');
  });

  it('muestra las diez decisiones, las Recomendaciones Profesionales y los próximos pasos', async () => {
    const el = (await pintar()).nativeElement as HTMLElement;
    expect(el.textContent).toContain('¿Qué decidió el cliente?');
    expect(el.querySelectorAll('.dc-op').length).toBe(10);
    expect(el.querySelectorAll('.dc-op-sub').length).toBe(2);
    expect(el.textContent).toContain('Fuente: Contigo: Recomendaciones Profesionales');
    // La de hoy se puede vincular; las anteriores a la conversación, no
    expect(el.querySelectorAll('.dc-vincular').length).toBe(1);
    expect(el.textContent).toContain('Anterior a esta conversación: no se vincula');
    expect(el.querySelectorAll('.dc-pasos input[type=checkbox]').length).toBe(3);
    expect(boton(el, 'Registrar la decisión').disabled).toBe(true);
  });

  it('una decisión con Recomendación Profesional queda pendiente hasta vincular una', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Formalizar una Recomendación Profesional').click();
    f.detectChanges();
    expect(store.decision().decision).toBe('formalizar-recomendacion');
    expect(el.querySelector('.dc-pendiente')?.textContent).toContain(
      'Queda pendiente de Recomendación Profesional',
    );
    boton(el, 'Vincular').click();
    f.detectChanges();
    expect(store.decision().rp?.folio).toBe('RP-2026-000515');
    expect(el.querySelector('.dc-pendiente')).toBeNull();
    expect(el.querySelector('.dc-vincular')?.textContent?.trim()).toBe('Vinculada');
  });

  it('posponer pide la fecha de seguimiento antes de registrar', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Posponer la decisión').click();
    f.detectChanges();
    expect(el.textContent).toContain('Fecha de seguimiento (obligatoria)');
    expect(el.textContent).toContain('Falta la fecha de seguimiento.');
    expect(boton(el, 'Registrar la decisión').disabled).toBe(true);
    const fecha = el.querySelector<HTMLInputElement>('input[type=date]')!;
    fecha.value = '2026-12-20';
    fecha.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(store.decision().fechaSeguimiento).toBe('2026-12-20');
    expect(el.textContent).not.toContain('Falta la fecha de seguimiento.');
    expect(boton(el, 'Registrar la decisión').disabled).toBe(false);
  });

  it('el resumen que queda registrado se ve antes de registrar', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Mantener su estrategia actual').click();
    f.detectChanges();
    boton(el, 'Ver el resumen que queda registrado').click();
    f.detectChanges();
    const pre = el.querySelector('pre')?.textContent ?? '';
    expect(pre).toContain('Revisión de estrategia de inversión · ');
    expect(pre).toContain('Datos del análisis: saldos de Contigo al');
    expect(pre).toContain('Decisión del cliente: Mantener su estrategia actual');
    expect(boton(el, 'Ocultar el resumen')).toBeTruthy();
  });

  it('registrar deja la decisión con sus fuentes y muestra «Decisión registrada»', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Considerar un rebalanceo').click();
    f.detectChanges();
    el.querySelectorAll<HTMLInputElement>('.dc-pasos input')[2].click();
    f.detectChanges();
    expect(store.decision().pasos).toEqual(['programar-seguimiento']);
    const fecha = el.querySelector<HTMLInputElement>('input[type=date]')!;
    fecha.value = '2026-12-30';
    fecha.dispatchEvent(new Event('input'));
    f.detectChanges();
    boton(el, 'Registrar la decisión').click();
    f.detectChanges();
    expect(store.registrada()?.codigoDecision).toBe('considerar-rebalanceo');
    expect(store.registrada()?.accion?.label).toBe('Pendiente de Recomendación Profesional');
    expect(store.decision().fuentes?.saldosAl).toBeTruthy();
    expect(store.soloLectura()).toBe(true);
    expect(el.textContent).toContain('Decisión registrada');
    expect(el.textContent).toContain('Considerar un rebalanceo o cambio de asignación');
    expect(el.querySelector('.dc-rp-hecha')?.textContent).toContain(
      'Queda pendiente de Recomendación Profesional',
    );
    expect(el.querySelector('.dc-seg')?.textContent).toMatch(/^Seguimiento el .*2026\.$/);
    expect(boton(el, 'Registrar la decisión')).toBeUndefined();
    const avisos = TestBed.inject(AvisoStore);
    boton(el, 'Enviar el resumen al cliente').click();
    expect(avisos.actual()?.texto).toContain('Resumen enviado al cliente');
  });

  it('como WN, no pone «Atrás»: solo «Registrar la decisión», deshabilitado hasta elegir', async () => {
    const el = (await pintar()).nativeElement as HTMLElement;
    expect(boton(el, 'Atrás')).toBeUndefined();
    expect((boton(el, 'Registrar la decisión') as HTMLButtonElement).disabled).toBe(true);
  });
});
