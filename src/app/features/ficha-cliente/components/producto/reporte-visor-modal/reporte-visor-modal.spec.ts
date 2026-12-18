import { TestBed } from '@angular/core/testing';
import { ReporteVisorModal } from './reporte-visor-modal';

describe('ReporteVisorModal', () => {
  afterEach(() => document.querySelectorAll('.rv-velo').forEach((v) => v.remove()));

  function crear(abierta = true) {
    const f = TestBed.createComponent(ReporteVisorModal);
    f.componentRef.setInput('html', '<!DOCTYPE html><html><body><main class="hoja">Reporte</main></body></html>');
    f.componentRef.setInput('nombre', 'reporte-fuerza-de-ventas-123.pdf');
    f.componentRef.setInput('abierta', abierta);
    f.detectChanges();
    return f;
  }

  // La modal se pasa al <body>.
  const el = (_f?: unknown) => document.body;
  const btn = (f: ReturnType<typeof crear>, nombre: string) => el(f).querySelector(`[aria-label="${nombre}"]`) as HTMLButtonElement;

  it('cerrada no muestra nada', () => {
    expect(el(crear(false)).querySelector('[role="dialog"]')).toBeNull();
  });

  it('muestra la barra del visor: nombre, página, zoom, descargar, imprimir y cerrar', () => {
    const f = crear();
    expect(el(f).querySelector('.rv-nombre')?.textContent?.trim()).toBe('reporte-fuerza-de-ventas-123.pdf');
    expect(el(f).querySelector('.rv-pag')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('1 / 1');
    expect(el(f).querySelector('.rv-zoom')?.textContent?.trim()).toBe('100%');
    for (const n of ['Alejar', 'Acercar', 'Descargar', 'Imprimir', 'Cerrar']) expect(btn(f, n)).not.toBeNull();
    expect(el(f).querySelector('iframe')?.srcdoc).toContain('Reporte');
  });

  it('el zoom sube y baja por pasos y se detiene en los extremos', () => {
    const f = crear();
    btn(f, 'Acercar').click();
    f.detectChanges();
    expect(el(f).querySelector('.rv-zoom')?.textContent?.trim()).toBe('110%');
    for (let i = 0; i < 10; i++) btn(f, 'Alejar').click();
    f.detectChanges();
    expect(el(f).querySelector('.rv-zoom')?.textContent?.trim()).toBe('50%');
    expect(btn(f, 'Alejar').disabled).toBe(true);
  });

  it('se cierra con la X y con Escape', () => {
    const f = crear();
    btn(f, 'Cerrar').click();
    f.detectChanges();
    expect(el(f).querySelector('[role="dialog"]')).toBeNull();
    f.componentRef.setInput('abierta', true);
    f.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    f.detectChanges();
    expect(el(f).querySelector('[role="dialog"]')).toBeNull();
  });
});
