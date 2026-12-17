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
    ...el.querySelectorAll<HTMLInputElement>('input[type=radio]'),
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
    // «Objetivo del cliente» sí; «Confirmar con el cliente» se omite por ahora
    expect(titulos).toEqual(['Objetivo del cliente']);
    expect(el.textContent).not.toContain('Total en Skandia');
    expect(el.textContent).toContain('Recomendación Profesional');
    expect(el.textContent).toContain('La última fue el');
    expect(el.textContent).toContain('Crear un objetivo con el cliente');
    // «Confirmar con el cliente» se omite por ahora
    expect(el.textContent).not.toContain('Su perfil de riesgo sigue vigente');
    // Solo contratos de Multifund: las obligatorias y las cesantías no se muestran
    expect(el.querySelectorAll('.fc-candado')).toHaveLength(0);
    expect(el.textContent).not.toContain('no explora alternativas en este producto');
    // Como en el retiro: «objetivo | número»; sin objetivo, solo el número
    expect(el.textContent).toContain('Mi ahorro');
    expect(el.textContent).not.toContain('Contrato 100007845517');
  });

  it('se elige un solo contrato: abre con el menos diversificado y «Seleccionar» lo cambia', async () => {
    const { f, el } = await pintar();
    const inicial = store.cliente().contratos ?? [];
    expect(inicial).toHaveLength(1);
    expect(checks(el).filter((c) => c.checked)).toHaveLength(1);
    // El que abre elegido lleva «Menos diversificado»; otro lleva «Más diversificado»
    const elegida = el.querySelector('.fc-ficha--on')!;
    expect(elegida.textContent).toContain('Menos diversificado');
    expect(el.textContent).toContain('Más diversificado');
    const otra = [...el.querySelectorAll<HTMLButtonElement>('.fc-cta')].find((b) => b.textContent?.includes('Seleccionar'))!;
    otra.click();
    f.detectChanges();
    expect(store.cliente().contratos).toHaveLength(1);
    expect(store.cliente().contratos).not.toEqual(inicial);
    expect(el.querySelectorAll('.fc-ficha--on')).toHaveLength(1);
  });

  // «Confirmar con el cliente» se omite por ahora: se retoma al volver a mostrar la sección
  it.skip('lo confirmado con el cliente y su nota quedan en el store', async () => {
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

  // «Objetivo de esta revisión» se omite por ahora: se retoma al volver a mostrar la sección
  it.skip('asociar un objetivo nuevo lo guarda y muestra su avance con el saldo marcado', async () => {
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
    expect(boton(el, 'Marcar todos') ?? boton(el, 'Desmarcar todos')).toBeUndefined();
  });

  describe('con el panel «Prototipo»', () => {
    // El caso del prototipo se guarda en localStorage: se deja el completo para las pruebas que corren después
    afterEach(() => {
      vi.useRealTimers();
      TestBed.inject(CasosEstrategia).elegir('completo');
      sessionStorage.clear();
      localStorage.clear();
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

    it('sin fondo voluntario, dice que no hay contratos de Multifund y no hay nada que marcar', async () => {
      TestBed.inject(CasosEstrategia).elegir('sin-voluntario');
      const { el } = await pintar();
      expect(checks(el).length).toBe(0);
      expect(el.textContent).toContain('No tiene contratos de Multifund para armar la estrategia.');
      expect(el.textContent).not.toContain('Contigo no entregó contratos');
      // No pide marcar lo que no se puede marcar
      expect(el.querySelector('.pc-marca')).toBeNull();
    });
  });
});
