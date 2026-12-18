import { TestBed } from '@angular/core/testing';
import { ESTADO_OBJETIVO_CLIENTE, type EstadoObjetivoCliente } from '../../constants/textos';
import { CasosEstrategia, DEMORAS_MS } from '../../state/casos-estrategia';
import { EstrategiaStore } from '../../state/estrategia.store';
import { ParteCliente } from './parte-cliente';

describe('ParteCliente', () => {
  let store: EstrategiaStore;

  /** Sin `estadoObjetivo`, «Objetivo del cliente» queda como en ESTADO_OBJETIVO_CLIENTE («Muy pronto» por ahora) */
  const pintar = async (estadoObjetivo?: EstadoObjetivoCliente) => {
    const f = TestBed.createComponent(ParteCliente);
    if (estadoObjetivo) f.componentRef.setInput('estadoObjetivo', estadoObjetivo);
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
    // «Objetivo del cliente» sí (por ahora «Muy pronto»); «Confirmar con el cliente» se omite por ahora
    expect(titulos).toEqual(['Objetivo del cliente']);
    expect(el.textContent).not.toContain('Total en Skandia');
    expect(el.textContent).toContain('Recomendación Profesional');
    expect(el.textContent).toContain('La última fue el');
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
    const otra = [...el.querySelectorAll<HTMLButtonElement>('.fc-cta')].find((b) =>
      b.textContent?.includes('Seleccionar'),
    )!;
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

  describe('«Objetivo del cliente»', () => {
    const OBJETIVO_GUARDADO = {
      id: 'nuevo-1',
      origen: 'nuevo' as const,
      tipo: 'vivienda' as const,
      nombre: 'Casa de campo',
      meta: 200_000_000,
      fecha: '2030-12-01',
    };
    const seccion = (el: HTMLElement) =>
      [...el.querySelectorAll('nc-es-seccion')].find((s) =>
        s.querySelector('.es-sec-t')?.textContent?.includes('Objetivo del cliente'),
      );

    it('por defecto sigue el interruptor ESTADO_OBJETIVO_CLIENTE', async () => {
      const { f } = await pintar();
      expect(f.componentInstance.estadoObjetivo()).toBe(ESTADO_OBJETIVO_CLIENTE);
    });

    it('en «Muy pronto» muestra el título y el aviso, sin ayuda, botones ni campos', async () => {
      const { el } = await pintar('muy-pronto');
      const s = seccion(el)!;
      expect(s).toBeDefined();
      expect(s.querySelector('.es-sec-a')).toBeNull();
      expect(el.textContent).not.toContain('Opcional: crea con el cliente su objetivo');
      const aviso = s.querySelector('.pc-pronto')!;
      expect(aviso.textContent?.trim()).toBe(
        'Muy pronto podrás crear con el cliente su objetivo y ver su saldo de hoy frente a la meta.',
      );
      expect(aviso.querySelector('svg')).not.toBeNull();
      expect(s.querySelectorAll('button, input, select, textarea')).toHaveLength(0);
      expect(boton(el, 'Crear un objetivo con el cliente')).toBeUndefined();
    });

    it('en «Muy pronto» no lee ni muestra un objetivo guardado', async () => {
      store.cambiarCliente({ ...store.cliente(), objetivo: OBJETIVO_GUARDADO });
      const { el } = await pintar('muy-pronto');
      expect(el.textContent).not.toContain('Casa de campo');
      expect(el.querySelector('.pc-pronto')).not.toBeNull();
    });

    it('en «Muy pronto» el aviso no cambia en solo lectura', async () => {
      store.registrarDecision({
        codigoDecision: 'mantener-estrategia',
        codigosPasos: [],
        fechaSeguimiento: null,
        notas: null,
      });
      const { el } = await pintar('muy-pronto');
      const s = seccion(el)!;
      expect(s.querySelector('.pc-pronto')?.textContent?.trim()).toBe(
        'Muy pronto podrás crear con el cliente su objetivo y ver su saldo de hoy frente a la meta.',
      );
      expect(s.querySelectorAll('button, input')).toHaveLength(0);
    });

    it('oculto: la sección no aparece', async () => {
      const { el } = await pintar('oculto');
      expect(seccion(el)).toBeUndefined();
      expect(el.querySelector('.pc-pronto')).toBeNull();
      expect(boton(el, 'Crear un objetivo con el cliente')).toBeUndefined();
    });

    it('activo: vuelve el componente completo, con su ayuda y «Crear un objetivo con el cliente»', async () => {
      const { el } = await pintar('activo');
      const s = seccion(el)!;
      expect(s.querySelector('.es-sec-a')?.textContent?.trim()).toBe(
        'Opcional: crea con el cliente su objetivo. Por ahora queda solo en esta conversación.',
      );
      expect(s.querySelector('.pc-pronto')).toBeNull();
      expect(boton(el, 'Crear un objetivo con el cliente')).toBeDefined();
    });

    it('activo: muestra el objetivo guardado en la conversación', async () => {
      store.cambiarCliente({ ...store.cliente(), objetivo: OBJETIVO_GUARDADO });
      const { el } = await pintar('activo');
      expect(el.textContent).toContain('Casa de campo');
    });

    it('activo: asociar un objetivo nuevo lo guarda y muestra su avance con el saldo marcado', async () => {
      const { f, el } = await pintar('activo');
      boton(el, 'Crear un objetivo con el cliente')!.click();
      f.detectChanges();
      boton(el, 'Asociar este objetivo')!.click();
      f.detectChanges();
      expect(store.cliente().objetivo).toMatchObject({ origen: 'nuevo', tipo: 'retiro' });
      expect(el.textContent).toContain('Retiro o pensión');
      expect(el.textContent).toContain('Sin meta en pesos.');
    });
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
