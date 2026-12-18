import { TestBed } from '@angular/core/testing';
import { ProductoDetallesMf } from './producto-detalles-mf';
import { DETALLES_MF } from '@features/ficha-cliente/data/productos.mock';
import { REPORTE_FV_MF } from '@features/ficha-cliente/data/reporte-fv.mock';

describe('ProductoDetallesMf', () => {
  function crear(detalles = DETALLES_MF) {
    const f = TestBed.createComponent(ProductoDetallesMf);
    f.componentRef.setInput('detalles', detalles);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  }

  const textos = (el: Element, sel: string) => [...el.querySelectorAll(sel)].map((e) => e.textContent?.trim());

  it('muestra los tres títulos y los campos del contrato y del seguro', () => {
    const el = crear();
    expect(textos(el, 'h3')).toEqual(['Más detalles del contrato', 'Coberturas del seguro', 'Beneficiarios de la Póliza de Seguro de Vida Individual asociado al Programa']);
    expect(el.textContent).toContain('Mezcla Invest-ed');
    expect(el.textContent).toContain('Primas brutas');
  });

  it('cada beneficiario va en tres tarjetas: nombre a todo el ancho, porcentaje y parentesco', () => {
    const el = crear();
    const anchos = el.querySelectorAll('.dm-campo--ancho');
    expect(anchos.length).toBe(DETALLES_MF.beneficiarios!.length);
    expect(textos(anchos[0], 'dt, dd')).toEqual(['Beneficiario 1', DETALLES_MF.beneficiarios![0].nombre]);
    expect(textos(el, '.dm-campo--ancho dt')).toEqual(['Beneficiario 1', 'Beneficiario 2', 'Beneficiario 3']);
    const lista = el.querySelector('[aria-labelledby="dm-beneficiarios"]')!;
    expect(textos(lista, 'dt').slice(0, 3)).toEqual(['Beneficiario 1', 'Porcentaje de beneficio', 'Parentesco']);
  });

  it('sin beneficiarios no muestra esa sección', () => {
    const el = crear({ ...DETALLES_MF, beneficiarios: undefined });
    expect(el.querySelector('#dm-beneficiarios')).toBeNull();
    expect(el.querySelector('.dm-campo--ancho')).toBeNull();
  });

  it('sin datos del reporte no muestra el botón', () => {
    expect(crear().querySelector('.dm-reporte')).toBeNull();
  });

  it('«Reporte de fuerza de ventas» abre el reporte en el visor', () => {
    const f = TestBed.createComponent(ProductoDetallesMf);
    f.componentRef.setInput('detalles', DETALLES_MF);
    f.componentRef.setInput('reporte', REPORTE_FV_MF);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const boton = el.querySelector('.dm-reporte') as HTMLButtonElement;
    expect(boton.textContent?.trim()).toBe('Reporte de fuerza de ventas (antiguo)');
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    boton.click();
    f.detectChanges();
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    expect(document.querySelector('.rv-nombre')?.textContent?.trim()).toMatch(/^reporte-fuerza-de-ventas-\d+_\d{6}\.pdf$/);
    f.destroy();
    expect(document.querySelector('.rv-velo')).toBeNull();
  });

  it('el segundo botón abre el mismo reporte con el diseño nuevo', () => {
    const f = TestBed.createComponent(ProductoDetallesMf);
    f.componentRef.setInput('detalles', DETALLES_MF);
    f.componentRef.setInput('reporte', REPORTE_FV_MF);
    f.detectChanges();
    const botones = (f.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.dm-reporte');
    expect([...botones].map((b) => b.textContent?.trim())).toEqual(['Reporte de fuerza de ventas (antiguo)', 'Reporte de fuerza de ventas (nuevo)']);
    botones[1].click();
    f.detectChanges();
    expect(document.querySelector<HTMLIFrameElement>('.rv-doc')?.srcdoc).toContain('class="deco"');
    f.destroy();
  });

  it('un campo sin valor dice «No disponible» con el ícono de información', () => {
    const el = crear();
    const itp = [...el.querySelectorAll('.dm-campo')].find((c) => c.textContent?.includes('(ITP)'))!;
    expect(itp.querySelector('dd')?.textContent?.trim()).toBe('No disponible');
    expect(itp.querySelector('.dm-info')).not.toBeNull();
  });
});
