import { TestBed } from '@angular/core/testing';
import { CasosEstrategia, DEMORAS_MS } from '../../state/casos-estrategia';
import { EstrategiaStore } from '../../state/estrategia.store';
import { ParteCliente } from './parte-cliente';

describe('ParteCliente', () => {
  let store: EstrategiaStore;

  const pintar = async () => {
    const f = TestBed.createComponent(ParteCliente);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return { f, el: f.nativeElement as HTMLElement };
  };
  const checks = (el: HTMLElement) => [
    ...el.querySelectorAll<HTMLInputElement>('input[type=checkbox]'),
  ];
  const boton = (el: HTMLElement, texto: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes(texto),
    );

  beforeEach(() => {
    localStorage.clear();
    store = TestBed.inject(EstrategiaStore);
    store.crearMision('revision-periodica');
  });

  it('pinta lo que tiene en Skandia, la última Recomendación Profesional, el objetivo y lo que se confirma', async () => {
    const { el } = await pintar();
    const titulos = [...el.querySelectorAll('.es-sec-t')].map((t) => t.textContent?.trim());
    expect(titulos).toEqual([
      'Lo que tiene en Skandia',
      'Objetivo de esta revisión',
      'Confirmar con el cliente',
    ]);
    expect(el.textContent).toContain('Total en Skandia');
    expect(el.textContent).toContain('Recomendación Profesional');
    expect(el.textContent).toContain('La última fue el');
    expect(el.textContent).toContain('Crear un objetivo con el cliente');
    expect(el.textContent).toContain('Su perfil de riesgo sigue vigente');
    // Las obligatorias y las cesantías se ven sin check, con su motivo
    expect(el.querySelectorAll('.sc-candado').length).toBeGreaterThan(0);
    expect(el.textContent).toContain('no explora alternativas en este producto');
  });

  it('la selección inicial (todos los voluntarios) queda guardada; desmarcar un contrato la cambia', async () => {
    const { f, el } = await pintar();
    const marcados = store.cliente().contratos ?? [];
    expect(marcados.length).toBe(checks(el).length);
    expect(checks(el).every((c) => c.checked)).toBe(true);
    checks(el)[0]!.click();
    f.detectChanges();
    expect(store.cliente().contratos?.length).toBe(marcados.length - 1);
    expect(el.querySelector('.pc-marca')).toBeNull();
    // «Marcar todos» y «Desmarcar todos»; sin ninguno marcado, el aviso pide marcar al menos uno
    boton(el, 'Marcar todos')!.click();
    f.detectChanges();
    expect(store.cliente().contratos?.length).toBe(marcados.length);
    boton(el, 'Desmarcar todos')!.click();
    f.detectChanges();
    expect(store.cliente().contratos).toEqual([]);
    expect(el.querySelector('.pc-marca')?.textContent).toContain(
      'Marca al menos un contrato para revisar su portafolio y sus alternativas.',
    );
  });

  it('lo confirmado con el cliente y su nota quedan en el store', async () => {
    const { f, el } = await pintar();
    const horizonte = boton(el, 'Su horizonte de inversión')!;
    horizonte.click();
    f.detectChanges();
    expect(store.cliente().confirmados).toEqual(['horizonte']);
    expect(horizonte.getAttribute('aria-pressed')).toBe('true');
    const nota = el.querySelector<HTMLTextAreaElement>('textarea')!;
    nota.value = 'Quiere comprar casa en dos años';
    nota.dispatchEvent(new Event('input'));
    expect(store.cliente().notaCliente).toBe('Quiere comprar casa en dos años');
  });

  it('asociar un objetivo nuevo lo guarda y muestra su avance con el saldo marcado', async () => {
    const { f, el } = await pintar();
    boton(el, 'Crear un objetivo con el cliente')!.click();
    f.detectChanges();
    boton(el, 'Asociar este objetivo')!.click();
    f.detectChanges();
    expect(store.cliente().objetivo).toMatchObject({ origen: 'nuevo', tipo: 'retiro' });
    expect(el.textContent).toContain('Retiro o pensión');
    expect(el.textContent).toContain('Sin meta en pesos.');
  });

  it('en solo lectura todo queda deshabilitado', async () => {
    store.registrarDecision({
      codigoDecision: 'mantener-estrategia',
      codigosPasos: [],
      fechaSeguimiento: null,
      notas: null,
    });
    const { el } = await pintar();
    expect(checks(el).every((c) => c.disabled)).toBe(true);
    expect(boton(el, 'Su perfil de riesgo sigue vigente')!.disabled).toBe(true);
    expect(el.querySelector<HTMLTextAreaElement>('textarea')!.disabled).toBe(true);
    expect(boton(el, 'Marcar todos') ?? boton(el, 'Desmarcar todos')).toBeUndefined();
  });

  describe('con el panel «Prototipo»', () => {
    afterEach(() => {
      vi.useRealTimers();
      sessionStorage.clear();
    });

    it('con demoras dice qué está consultando y pinta cada sección cuando llega', async () => {
      vi.useFakeTimers();
      TestBed.inject(CasosEstrategia).cambiarDemoras(true);
      const f = TestBed.createComponent(ParteCliente);
      f.detectChanges();
      const el = f.nativeElement as HTMLElement;
      expect(el.textContent).toContain('Consultando sus contratos en Contigo…');
      expect(el.textContent).toContain('Consultando sus Recomendaciones Profesionales…');
      expect(checks(el).length).toBe(0);
      vi.advanceTimersByTime(DEMORAS_MS.contratos);
      f.detectChanges();
      expect(el.textContent).not.toContain('Consultando sus contratos');
      expect(checks(el).length).toBeGreaterThan(0);
      expect(el.textContent).toContain('Consultando sus Recomendaciones Profesionales…');
      vi.advanceTimersByTime(DEMORAS_MS.perfil);
      f.detectChanges();
      expect(el.querySelector('[role="status"]')).toBeNull();
      expect(el.textContent).toContain('La última fue el');
    });

    it('si un servicio no respondió, dice qué falta y de dónde', async () => {
      TestBed.inject(CasosEstrategia).elegir('sin-respuesta');
      const { el } = await pintar();
      expect(el.textContent).toContain(
        'No disponible · Contigo no respondió a tiempo (Recomendaciones Profesionales).',
      );
    });

    it('sin fondo voluntario, las obligatorias se ven y no hay nada que marcar', async () => {
      TestBed.inject(CasosEstrategia).elegir('sin-voluntario');
      const { el } = await pintar();
      expect(checks(el).length).toBe(0);
      expect(el.querySelectorAll('.sc-candado').length).toBeGreaterThan(0);
      // No pide marcar lo que no se puede marcar
      expect(el.querySelector('.pc-marca')).toBeNull();
    });
  });
});
