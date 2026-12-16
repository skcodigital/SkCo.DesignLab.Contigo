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

  it('muestra las cinco decisiones, las Recomendaciones Profesionales y los próximos pasos', async () => {
    const el = (await pintar()).nativeElement as HTMLElement;
    expect(el.querySelector('.dc-opciones')?.getAttribute('aria-label')).toBe('¿Qué decidió el cliente?');
    expect(el.querySelectorAll('.dc-op').length).toBe(5);
    expect(el.querySelectorAll('.dc-op-sub').length).toBe(0);
    expect(el.textContent).toContain('Fuente: Contigo: Recomendaciones Profesionales');
    // La de hoy se puede vincular; las anteriores a la conversación, no
    expect(el.querySelectorAll('.dc-vincular').length).toBe(1);
    expect(el.textContent).toContain('Anterior a esta conversación: no se vincula');
    expect(el.querySelectorAll('.dc-prox input[type=checkbox]').length).toBe(1);
    expect(el.textContent).toContain('Agendar reunión de seguimiento');
    expect(el.textContent).toContain('Notas del Financial Planner');
    expect(boton(el, 'Registrar la decisión').disabled).toBe(true);
  });

  it('una decisión con Recomendación Profesional queda pendiente hasta vincular una', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Estrategia Invested de Skandia').click();
    f.detectChanges();
    expect(store.decision().decision).toBe('invested');
    expect(el.querySelector('.dc-pendiente')?.textContent).toContain(
      'Queda pendiente de Recomendación Profesional',
    );
    boton(el, 'Vincular').click();
    f.detectChanges();
    expect(store.decision().rp?.folio).toBe('RP-2026-000515');
    expect(el.querySelector('.dc-pendiente')).toBeNull();
    expect(el.querySelector('.dc-vincular')?.textContent?.trim()).toBe('Vinculada');
  });

  it('con la fecha de la reunión de seguimiento se habilita agendarla en Google Calendar o Teams', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Mantener su estrategia actual').click();
    f.detectChanges();
    expect(el.querySelector('.dc-agenda-op')?.getAttribute('href')).toBeNull();
    const fecha = el.querySelector<HTMLInputElement>('input[type=date]')!;
    fecha.value = '2026-12-20';
    fecha.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(store.decision().fechaSeguimiento).toBe('2026-12-20');
    expect(store.decision().pasos).toEqual(['programar-seguimiento']);
    expect(el.querySelector('.dc-agenda-op')?.getAttribute('href')).toContain('calendar.google.com');
    expect(boton(el, 'Registrar la decisión').disabled).toBe(false);
  });

  it('el resumen para el cliente se ve antes de registrar: el correo, de usted por defecto', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Mantener su estrategia actual').click();
    f.detectChanges();
    el.querySelector<HTMLElement>('.dc-resc summary')!.click();
    f.detectChanges();
    expect(el.querySelector('.dc-resc summary')?.textContent).toBe('Ver resumen para el cliente');
    const pre = el.querySelector('pre')?.textContent ?? '';
    expect(pre).toMatch(/^Hola, \S+:/);
    expect(pre).toContain('Gracias por su tiempo hoy. Le comparto el resumen de nuestra conversación sobre «Revisión de estrategia de inversión».');
    expect(pre).toContain('Lo que decidimos\n- Mantener su estrategia actual');
    // Sin estrategia armada no hay avisos de la simulación ni del camino
    expect(pre).not.toContain('Avisos importantes');
    expect(pre.endsWith('Quedo a su disposición para cualquier pregunta.')).toBe(true);
  });

  it('con «Enviar resumen…» marcado, el asesor elige tratar al cliente de tú o de usted en el correo', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Mantener su estrategia actual').click();
    f.detectChanges();
    // Solo con la casilla marcada
    expect(el.querySelector('nc-trato-correo')).toBeNull();
    el.querySelector<HTMLInputElement>('.dc-prox input[type=checkbox]')!.click();
    f.detectChanges();
    const grupo = el.querySelector('nc-trato-correo [role=radiogroup]')!;
    expect(grupo.textContent).toContain('En el correo, trata al cliente de');
    const radios = [...grupo.querySelectorAll<HTMLButtonElement>('[role=radio]')];
    expect(radios.map((r) => r.textContent?.trim())).toEqual(['Usted', 'Tú']);
    expect(radios[0].getAttribute('aria-checked')).toBe('true');

    radios[1].click();
    f.detectChanges();
    expect(radios[1].getAttribute('aria-checked')).toBe('true');
    const pre = el.querySelector('pre')?.textContent ?? '';
    expect(pre).toContain('Gracias por tu tiempo hoy. Te comparto el resumen');
    expect(pre).toContain('- Mantener tu estrategia actual');
    expect(pre).toContain('Quedo a tu disposición para cualquier pregunta.');
    expect(pre).not.toContain('Enviar el resumen al cliente');
    // Se recuerda para la próxima vez
    expect(localStorage.getItem('nc.planeacion.correoTrato')).toBe('tu');
  });

  it('registrar deja la decisión con sus fuentes y muestra «Decisión registrada»', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Estrategia Invested de Skandia').click();
    f.detectChanges();
    const fecha = el.querySelector<HTMLInputElement>('input[type=date]')!;
    fecha.value = '2026-12-30';
    fecha.dispatchEvent(new Event('input'));
    f.detectChanges();
    boton(el, 'Registrar la decisión').click();
    f.detectChanges();
    expect(store.registrada()?.codigoDecision).toBe('invested');
    expect(store.registrada()?.accion?.label).toBe('Pendiente de Recomendación Profesional');
    expect(store.decision().fuentes?.saldosAl).toBeTruthy();
    expect(store.soloLectura()).toBe(true);
    expect(el.textContent).toContain('Decisión registrada');
    expect(el.textContent).toContain('Estrategia Invested de Skandia');
    expect(el.querySelector('.dc-rp-hecha')?.textContent).toContain(
      'Queda pendiente de Recomendación Profesional',
    );
    expect(el.querySelector('.dc-seg')?.textContent).toMatch(/^Seguimiento el .*2026\.$/);
    expect(boton(el, 'Registrar la decisión')).toBeUndefined();
    // Registrada, el trato del correo se elige junto a «Enviar el resumen al cliente»
    expect(el.querySelectorAll('nc-trato-correo [role=radio]').length).toBe(2);
    const avisos = TestBed.inject(AvisoStore);
    boton(el, 'Enviar el resumen al cliente').click();
    expect(avisos.actual()?.texto).toContain('Resumen enviado al cliente');
  });

  it('pone «Atrás» y «Registrar la decisión», deshabilitado hasta elegir', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    expect((boton(el, 'Registrar la decisión') as HTMLButtonElement).disabled).toBe(true);
    boton(el, 'Atrás').click();
    expect(store.actual()).not.toBe('decision');
  });
});
