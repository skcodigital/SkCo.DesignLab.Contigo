import { TestBed } from '@angular/core/testing';
import { MOVIMIENTOS_MF } from '@features/ficha-cliente/data/movimientos-mf.mock';
import { MovimientoDetalleModal } from './movimiento-detalle-modal';

describe('MovimientoDetalleModal', () => {
  afterEach(() => document.querySelectorAll('.md-velo').forEach((v) => v.remove()));

  const sustitucion = MOVIMIENTOS_MF.find((m) => m.tipo === 'Sustitución fondo')!;

  function crear() {
    const f = TestBed.createComponent(MovimientoDetalleModal);
    f.componentRef.setInput('mov', sustitucion);
    f.componentRef.setInput('contrato', '100000063061');
    f.detectChanges();
    return f;
  }
  const txt = (s: string) => document.body.querySelector(s)?.textContent?.replace(/\s+/g, ' ').trim();

  it('los datos de ejemplo traen la venta y la compra por el mismo valor', () => {
    const u = sustitucion.unidades!;
    expect(u.map((x) => x.tipo)).toEqual(['Compra', 'Venta']);
    expect(u.reduce((s, x) => s + x.total, 0)).toBe(0);
    for (const x of u) expect(x.unidades * x.valorUnidad).toBeCloseTo(x.total, 6);
  });

  it('muestra el tipo, el título, los datos y el detalle de unidades', () => {
    crear();
    expect(txt('.md-tag')).toBe('Sustitución fondo');
    expect(txt('.md-tit')).toBe('Detalle del movimiento');
    expect([...document.body.querySelectorAll('.md-datos div')].map((d) => [d.querySelector('dt')?.textContent?.trim(), d.querySelector('dd')?.textContent?.trim()])).toEqual([
      ['Contrato', '100000063061'],
      ['Fecha efectiva', '18/09/2026'],
      ['Valor transacción', '$8.500.000'],
    ]);
    expect([...document.body.querySelectorAll('.md-tabla th')].map((t) => t.textContent?.trim())).toEqual([
      'Portafolio',
      'Tipo',
      'Unidades',
      'Valor unidad',
      'Total',
    ]);
    const filas = [...document.body.querySelectorAll('.md-tabla tbody tr')].map((r) =>
      [...r.querySelectorAll('td')].map((c) => c.textContent?.trim()).join(' '),
    );
    expect(filas).toEqual([
      'FPV Especial Activos Alternativos Compra 712,00 $11.938,28 $8.500.000,00',
      'FPV Especial Inmobiliario Global Venta -537,25 $15.821,45 -$8.500.000,00',
    ]);
  });

  it('cierra con la X, con «Regresar» y con Escape', () => {
    const f = crear();
    const cerrar = vi.fn();
    f.componentInstance.cerrar.subscribe(cerrar);
    (document.body.querySelector('.md-x') as HTMLButtonElement).click();
    (document.body.querySelector('.md-regresar') as HTMLButtonElement).click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(cerrar).toHaveBeenCalledTimes(3);
  });

  it('se pasa al <body> y lo quita al cerrar', () => {
    const f = crear();
    expect(document.body.querySelector(':scope > .md-velo [role="dialog"]')).not.toBeNull();
    f.destroy();
    expect(document.body.querySelector('.md-velo')).toBeNull();
  });
});
