import { TestBed } from '@angular/core/testing';
import { SesionGrabadaStore } from '../../../state/sesion-grabada.store';
import { SEGUNDOS_POR_PARTE } from '../../../utils/sesion-grabada';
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

  // El enlace del PDF está oculto (conPdfPresentacion = false); vuelve a correr al devolverlo
  it.skip('la presentación del actual vs nuevo se descarga en PDF sin haber abierto «Arma la estrategia»', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), camino: 'autogestion', gestion: 'total', propuesta: { SKPRO2: 60, SKAUSA: 40 } });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    const pdf = boton(el, 'Descargar en PDF la presentación de resultados del actual vs nuevo');
    expect(pdf).toBeTruthy();
    expect(pdf.disabled).toBe(false);
    expect(el.querySelector('.dc-pdf-ayuda')).toBeNull();
  });

  it('muestra las cinco decisiones, las Recomendaciones Profesionales y los próximos pasos', async () => {
    const el = (await pintar()).nativeElement as HTMLElement;
    expect(el.querySelector('.dc-opciones')?.getAttribute('aria-label')).toBe('¿Qué decidió el cliente?');
    expect(el.querySelectorAll('.dc-op').length).toBe(5);
    expect(el.querySelectorAll('.dc-op-sub').length).toBe(0);
    // Recomendación Profesional: por dónde se hará el proceso (la lista para vincular está oculta, conVinculoRp)
    expect(el.querySelectorAll('.dc-proc input[type=radio]').length).toBe(2);
    expect(el.textContent).toContain('Se hará el proceso por su Portal Clientes');
    expect(el.textContent).toContain('Se hará el proceso a través de la Recomendación Profesional de Contigo');
    expect(el.querySelectorAll('.dc-prox input[type=checkbox]').length).toBe(1);
    expect(el.textContent).toContain('Agendar reunión de seguimiento');
    expect(el.textContent).toContain('Notas del Financial Planner');
    // Sin nada armado en «Armar estrategia»: llega marcada «Mantener su estrategia actual» y las demás bloqueadas
    expect(el.querySelector('.dc-op--on')?.textContent).toContain('Mantener su estrategia actual');
    expect(el.querySelectorAll('.dc-op:disabled').length).toBe(4);
  });

  // La lista para vincular la Recomendación Profesional está oculta (conVinculoRp = false)
  it.skip('una decisión con Recomendación Profesional queda pendiente hasta vincular una', async () => {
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

  it('al marcar «Enviar resumen…» se ve la vista previa del correo, con remitente, destinatario y asunto, de usted por defecto', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Mantener su estrategia actual').click();
    f.detectChanges();
    expect(el.querySelector('.dc-mail')).toBeNull();
    el.querySelector<HTMLInputElement>('.dc-envio input[type=checkbox]')!.click();
    f.detectChanges();
    const cab = el.querySelector('.dc-mail-cab')?.textContent ?? '';
    expect(cab).toContain('De');
    expect(cab).toContain('Para');
    expect(cab).toContain('Asunto');
    expect(cab).toContain('Resumen de nuestra conversación: Revisión de estrategia de inversión');
    const pre = el.querySelector('.dc-mail-cuerpo')?.textContent ?? '';
    expect(pre).toMatch(/^Hola, \S+:/);
    expect(pre).toContain('Gracias por su tiempo hoy. Le comparto el resumen de nuestra conversación sobre «Revisión de estrategia de inversión».');
    expect(pre).toContain('Lo que decidimos\n- Mantener su estrategia actual');
    // Sin estrategia armada no hay avisos de la simulación ni del camino
    expect(pre).not.toContain('Avisos importantes');
    expect(pre.endsWith('Quedo a su disposición para cualquier pregunta.')).toBe(true);
  });

  it('el correo lleva su última Recomendación Profesional y lo que resumió la IA de la sesión grabada', async () => {
    const sesion = TestBed.inject(SesionGrabadaStore);
    const clave = store.claveSesion();
    sesion.empezar(clave, 'virtual');
    sesion.permisos(clave);
    sesion.tic(clave, SEGUNDOS_POR_PARTE * 1000 * 99);
    sesion.detener(clave);
    sesion.terminar(clave);
    sesion.pedirResumen(clave);
    sesion.resumenListo(clave);
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    boton(el, 'Mantener su estrategia actual').click();
    el.querySelector<HTMLInputElement>('.dc-envio input[type=checkbox]')!.click();
    f.detectChanges();
    const pre = el.querySelector('.dc-mail-cuerpo')?.textContent ?? '';
    const secciones = pre.split('\n\n').map((b) => b.split('\n')[0]);
    expect(secciones.slice(2, 6)).toEqual([
      'Lo que hablamos',
      'Lo que decidimos',
      'Su Recomendación Profesional',
      'Próximos pasos',
    ]);
    expect(pre).toMatch(/- Su última Recomendación Profesional es del .*: perfil .*\./);
    expect(pre).toContain('- El cliente prefiere gestionar su estrategia');
    // Las alertas de la sesión son para el asesor: no van al correo
    expect(pre).not.toContain('revisar la liquidez');
  });

  it('fuera de su perfil: la nota junto a «Registrar la decisión», sin bloquearla, y la constancia en el correo', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), camino: 'autogestion', gestion: 'total', propuesta: { SKAUSA: 100 } });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    const nota = el.querySelector('.dc-fuera');
    expect(nota?.textContent).toContain('La estrategia elegida está por fuera de su perfil de riesgo. Para registrarla, haz en Contigo la Recomendación Profesional');
    expect(boton(el, 'Registrar la decisión').disabled).toBe(false);
    el.querySelector<HTMLInputElement>('.dc-envio input[type=checkbox]')!.click();
    f.detectChanges();
    expect(el.querySelector('.dc-mail-cuerpo')?.textContent).toContain(
      '- La estrategia elegida está por fuera de su perfil de riesgo. Para registrarla, haremos una Recomendación Profesional en la que usted deja constancia',
    );
    // La decisión es la armada en el paso anterior: las demás quedan bloqueadas (se cambian en «Armar estrategia»)
    expect(el.querySelector('.dc-op--on')?.textContent).toContain('Gestión total');
    expect(boton(el, 'Mantener su estrategia actual').disabled).toBe(true);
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
    const pre = el.querySelector('.dc-mail-cuerpo')?.textContent ?? '';
    expect(pre).toContain('Gracias por tu tiempo hoy. Te comparto el resumen');
    expect(pre).toContain('- Mantener tu estrategia actual');
    expect(pre).toContain('Quedo a tu disposición para cualquier pregunta.');
    expect(pre).not.toContain('Enviar el resumen al cliente');
    // Se recuerda para la próxima vez
    expect(localStorage.getItem('nc.planeacion.correoTrato')).toBe('tu');
  });

  it('registrar deja la decisión con sus fuentes y lo muestra todo sin poder editarlo', async () => {
    // Invested armado en el paso anterior: el Cierre llega con esa decisión
    store.cambiarAlternativas({ ...store.alternativas(), camino: 'invested' });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    expect(store.decision().decision).toBe('invested');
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
    // Registrada: la constancia arriba y todo lo elegido debajo, deshabilitado; el resumen se ve y se copia
    expect(el.querySelector('.dc-hecha')?.textContent).toContain('Estrategia Invested de Skandia');
    const tarjetas = [...el.querySelectorAll<HTMLButtonElement>('.dc-op')];
    expect(tarjetas.length).toBeGreaterThan(1);
    expect(tarjetas.every((b) => b.disabled)).toBe(true);
    expect(el.querySelector('.dc-op--on')?.textContent).toContain('Estrategia Invested de Skandia');
    expect(el.querySelector<HTMLInputElement>('input[type=date]')?.disabled).toBe(true);
    expect(el.querySelector('.dc-mail')).not.toBeNull();
    expect(el.querySelector<HTMLButtonElement>('.dc-copiar')?.disabled).toBe(false);
    expect(boton(el, 'Registrar la decisión')).toBeUndefined();
    // Registrada: el pie ofrece «Atrás» y «Salir» (cierra el journey)
    const salidas: unknown[] = [];
    f.componentInstance.salir.subscribe(() => salidas.push(1));
    boton(el, 'Salir').click();
    expect(salidas.length).toBe(1);
  });

  it('pone «Atrás» y «Registrar la decisión»', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    expect(boton(el, 'Registrar la decisión')).toBeDefined();
    boton(el, 'Atrás').click();
    expect(store.actual()).not.toBe('decision');
  });
});
