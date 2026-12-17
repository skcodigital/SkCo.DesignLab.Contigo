import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { sinGraficaEnDesempeno } from '../../../piezas/detalle-fondo/desempeno/sin-grafica.testing';
import { EstrategiaStore } from '../../../state/estrategia.store';
import { ParteAlternativas } from '../parte-alternativas';

describe('CaminoAutogestion', () => {
  let store: EstrategiaStore;

  const pintar = async () => {
    const f = TestBed.createComponent(ParteAlternativas);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  };
  const radios = (el: HTMLElement, grupo: string) => [
    ...el.querySelectorAll<HTMLButtonElement>(
      `[role="radiogroup"][aria-label="${grupo}"] [role="radio"]`,
    ),
  ];
  const boton = (el: HTMLElement, texto: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent?.replace(/\s+/g, ' ').trim() === texto,
    );
  const limpio = (el: Element) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const suma = (p: Record<string, number>) => Object.values(p).reduce((a, b) => a + b, 0);

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [ParteAlternativas],
      providers: [provideRouter([])],
    });
    sinGraficaEnDesempeno(ParteAlternativas);
    store = TestBed.inject(EstrategiaStore);
    store.reiniciar();
    store.crearMision('revision-periodica');
    store.ir('alternativas');
    store.cambiarAlternativas({ ...store.alternativas(), camino: 'autogestion' });
  });
  afterEach(() => document.querySelectorAll('.dfo-velo').forEach((v) => v.remove()));

  it('pinta los tres tipos de gestión sin elegir; gestión total arranca con lo de hoy y su resultado', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Arma la estrategia');
    const tipos = radios(el, 'Arma la estrategia');
    expect(tipos.map((b) => limpio(b.querySelector('.ag-tipo-n')!))).toEqual([
      'Gestión parcial',
      'Gestión total',
      'Gestión de aportes futuros',
    ]);
    expect(tipos.every((b) => b.getAttribute('aria-checked') === 'false')).toBe(true);
    expect(el.querySelector('nc-es-monitor-estrategia')).toBeNull();

    tipos[1]!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const v = store.alternativas();
    expect(v.gestion).toBe('total');
    expect(Object.keys(v.propuesta).length).toBeGreaterThan(1);
    expect(suma(v.propuesta)).toBe(100);
    expect(Object.keys(v.nombres ?? {})).toEqual(Object.keys(v.propuesta));
    expect(el.textContent).not.toContain('Nueva distribución');
    expect(el.textContent).toContain('Monitor de la estrategia');
    expect(el.querySelectorAll('.me-chip').length).toBe(Object.keys(v.propuesta).length);
    expect(el.textContent).toContain('Suman 100 %');
    expect(el.textContent).not.toContain('Simulación para la conversación, no una recomendación');
  });

  it('gestión parcial pide el portafolio y la distribución arranca con todo en él', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), gestion: 'parcial', propuesta: {} });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('¿Qué portafolio rebalancea?');
    expect(el.querySelector('nc-es-monitor-estrategia')).toBeNull();
    const opcion = radios(el, 'Portafolio a rebalancear')[0]!;
    const nombre = limpio(opcion.querySelector('.ag-parcial-n')!);
    expect(limpio(opcion.querySelector('.ag-parcial-d')!)).toMatch(/^\$[\d.,]+ M · \d+ %$/);
    opcion.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const v = store.alternativas();
    expect(v.parcial).toBeTruthy();
    expect(v.propuesta).toEqual({ [v.parcial!]: 100 });
    expect(opcion.getAttribute('aria-checked')).toBe('true');
    expect(limpio(el.querySelector('.me-chip-n')!)).toBe(nombre);

    // Al quitarlo no vuelven los de hoy: invita a agregar el portafolio por el que se cambia, que entra con el 100 %
    el.querySelector<HTMLButtonElement>('.me-x')!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(store.alternativas().propuesta).toEqual({});
    expect(el.querySelectorAll('.me-chip').length).toBe(0);
    expect(el.querySelector('.me-invita')).not.toBeNull();
    const sel = el.querySelector<HTMLSelectElement>('.me-agregar select')!;
    const otro = [...sel.options].find((o) => o.value && !o.disabled && o.value !== v.parcial)!.value;
    sel.value = otro;
    sel.dispatchEvent(new Event('change'));
    f.detectChanges();
    boton(el, 'Agregar')!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(store.alternativas().propuesta).toEqual({ [otro]: 100 });
    expect(el.querySelector('.me-invita')).toBeNull();
  });

  it('en aportes futuros el resultado se ve desde el inicio, aunque no se haya cambiado ningún porcentaje', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), gestion: 'aportes', propuesta: {} });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('nc-resultado-propuesta')).not.toBeNull();
  });

  it('el monitor agrega un portafolio en 0 %, reparte el resto al escribir un porcentaje y quita', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), gestion: 'aportes', propuesta: {} });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    const listo = async () => {
      f.detectChanges();
      await f.whenStable();
      f.detectChanges();
    };
    // Sin propuesta, arranca con los portafolios de hoy
    const deHoy = el.querySelectorAll('.me-chip').length;
    expect(deHoy).toBeGreaterThan(1);
    expect(el.textContent).toContain('Suman 100 %');

    const sel = el.querySelector<HTMLSelectElement>('.me-agregar select')!;
    // Los cerrados se ven pero no se pueden elegir
    const cerrada = [...sel.options].find((o) => o.disabled);
    expect(cerrada?.textContent).toContain('cerrado, no se puede elegir');
    const abierta = [...sel.options].find((o) => o.value && !o.disabled)!;
    sel.value = abierta.value;
    sel.dispatchEvent(new Event('change'));
    await listo();
    boton(el, 'Agregar')!.click();
    await listo();
    const p = store.alternativas().propuesta;
    expect(Object.keys(p).length).toBe(deHoy + 1);
    expect(p[abierta.value]).toBe(0);
    expect(suma(p)).toBe(100);

    const nuevo = Object.keys(p).at(-1)!;
    const campos = el.querySelectorAll<HTMLInputElement>('.me-chip input[type="number"]');
    const campo = campos[campos.length - 1]!;
    campo.value = '40';
    campo.dispatchEvent(new Event('change'));
    await listo();
    expect(store.alternativas().propuesta[nuevo]).toBe(40);
    expect(suma(store.alternativas().propuesta)).toBe(100);

    boton(el, 'Repartir por igual')!.click();
    await listo();
    const iguales = Object.values(store.alternativas().propuesta);
    expect(Math.max(...iguales) - Math.min(...iguales)).toBeLessThanOrEqual(1);

    el.querySelectorAll<HTMLButtonElement>('.me-x')[0]!.click();
    await listo();
    expect(Object.keys(store.alternativas().propuesta).length).toBe(deHoy);
    expect(suma(store.alternativas().propuesta)).toBe(100);
  });

  it('el monitor cambia de periodo y muestra la tabla con las cifras del paso 2', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), gestion: 'total', propuesta: {} });
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    radios(el, 'Arma la estrategia')[1]!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const periodo = radios(el, 'Periodo del monitor');
    expect(periodo.map((b) => limpio(b))).toEqual(['3 m', '6 m', 'YTD', '12 m', '24 m', 'Inicio', 'Personalizado']);
    expect(periodo[3]!.getAttribute('aria-checked')).toBe('true');
    periodo[1]!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(radios(el, 'Periodo del monitor')[1]!.getAttribute('aria-checked')).toBe('true');
    const cols = [...el.querySelectorAll('.me-tabla thead th')].map((t) => limpio(t));
    expect(cols).toEqual(['Portafolio', 'Valor de la unidad', 'Saldo', 'Aportes', 'Retiros', 'Ganancia', 'TIR']);
    expect(el.querySelectorAll('.me-tabla tbody tr').length).toBeGreaterThan(0);
  });

  it('en solo lectura no se puede cambiar el tipo ni la lista', async () => {
    store.cambiarAlternativas({
      ...store.alternativas(),
      gestion: 'total',
      propuesta: { SKPRO2: 100 },
    });
    store.registrarDecision({
      codigoDecision: 'mantener-estrategia',
      codigosPasos: [],
      fechaSeguimiento: null,
      notas: null,
    });
    const el = (await pintar()).nativeElement as HTMLElement;
    expect(radios(el, 'Arma la estrategia').every((b) => b.disabled)).toBe(true);
    expect(el.querySelector<HTMLInputElement>('.me-chip input[type="number"]')!.disabled).toBe(true);
    expect(el.querySelector('.me-agregar')).toBeNull();
    expect(el.querySelector('.me-x')).toBeNull();
  });

  it('la lista para agregar lleva el punto del perfil del catálogo, con su título, y la leyenda', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), gestion: 'aportes', propuesta: {} });
    const el = (await pintar()).nativeElement as HTMLElement;
    const sel = el.querySelector<HTMLSelectElement>('.me-agregar select')!;
    const ops = [...sel.options].filter((o) => o.value);
    const punto = (o: HTMLOptionElement) => o.querySelector('i.pp')!;

    // El primero de Multifund es de los principales: FPV abierto y conservador
    const primera = ops[0]!;
    expect(primera.textContent).toMatch(/· Conservador$/);
    expect(punto(primera).classList).toContain('pp--conservador');
    expect(punto(primera).getAttribute('title')).toBe('Perfil conservador');
    expect(punto(primera).getAttribute('aria-hidden')).toBe('true');
    const agresiva = ops.find((o) => !o.disabled && /· Agresivo/.test(o.textContent ?? ''))!;
    expect(punto(agresiva).classList).toContain('pp--agresivo');
    // El cerrado no dice su perfil: sin color ni título, solo el espacio
    const cerrada = ops.find((o) => o.disabled)!;
    expect(punto(cerrada).className).toBe('pp');
    expect(punto(cerrada).hasAttribute('title')).toBe(false);
    expect(limpio(el.querySelector('nc-es-monitor-estrategia nc-es-leyenda-perfil')!)).toBe(
      'Color según el perfil del portafolio: Conservador Moderado Agresivo',
    );
  });

  it('solo ofrece FPV abiertos, especiales y CAT y FIC con valor de unidad reciente; los CAT cerrados se ven', async () => {
    store.cambiarAlternativas({ ...store.alternativas(), gestion: 'aportes', propuesta: {} });
    const el = (await pintar()).nativeElement as HTMLElement;
    const sel = el.querySelector<HTMLSelectElement>('.me-agregar select')!;
    const valores = [...sel.options].map((o) => o.value);
    // La pensión obligatoria, las cesantías y el sin clasificación (último valor de unidad de 2025) no se ofrecen
    for (const id of ['FPOBMOD', 'FCESLP', 'SKRF19']) expect(valores, id).not.toContain(id);
    // Los CAT van en Multifund, después de los especiales, deshabilitados (cerrados hasta su vencimiento)
    const multifund = [...sel.querySelectorAll('optgroup')].find((g) => g.label === 'Multifund')!;
    const ids = [...multifund.querySelectorAll('option')].map((o) => o.value);
    expect(ids.slice(-2)).toEqual(['SRF427', 'SKTD6A']);
    expect(ids.indexOf('SKDIN2')).toBeLessThan(ids.indexOf('SRF427'));
    for (const id of ['SRF427', 'SKTD6A'])
      expect(sel.querySelector<HTMLOptionElement>(`option[value="${id}"]`)!.disabled, id).toBe(true);
  });
});
