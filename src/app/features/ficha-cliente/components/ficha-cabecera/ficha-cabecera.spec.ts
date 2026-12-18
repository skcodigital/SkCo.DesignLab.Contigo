import { TestBed } from '@angular/core/testing';
import { AvisoStore } from '@core/state/aviso.store';
import { CLIENTE_OSCAR } from '@features/ficha-cliente/data/cliente.mock';
import { FichaCabecera } from './ficha-cabecera';

describe('FichaCabecera', () => {
  function crear(cliente = CLIENTE_OSCAR) {
    const f = TestBed.createComponent(FichaCabecera);
    f.componentRef.setInput('cliente', cliente);
    f.componentRef.setInput('contrato', '#100000063061');
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  }

  it('muestra el segmento del cliente en la barra de identidad', () => {
    const seg = crear().querySelector('.idbar .seg');
    expect(seg?.textContent?.trim()).toBe('Privilegio');
  });

  it('al tocar el segmento lo copia y avisa', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const aviso = TestBed.inject(AvisoStore);
    (crear().querySelector('.seg') as HTMLButtonElement).click();
    await Promise.resolve();
    expect(writeText).toHaveBeenCalledWith('Privilegio');
    expect(aviso.actual()?.texto).toBe('Segmento copiado');
  });

  it('sin segmento no muestra la etiqueta', () => {
    expect(crear({ ...CLIENTE_OSCAR, segmento: undefined }).querySelector('.seg')).toBeNull();
  });
});
