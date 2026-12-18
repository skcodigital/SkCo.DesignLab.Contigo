import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AVISO_SALE_DE_CERRADO } from '../../../logica/estrategia/comparacion';
import { movimientosDistribucion } from '../../../logica/estrategia/movimientos';
import { QueSaleQueEntra } from './que-sale-que-entra';

// Datos ficticios: ALFA pasa de 60 % a 30 % (sale plata), BETA de 40 % a 70 % (entra)
const MOV = movimientosDistribucion(
  { ALFA: 60_000_000, BETA: 40_000_000 },
  { ALFA: 30, BETA: 70 },
)!;

@Component({
  imports: [QueSaleQueEntra],
  template: `<nc-es-que-sale-que-entra
    [m]="m"
    [nombres]="nombres"
    saldoAl="2026-11-30"
    [cerrado]="cerrado()"
  />`,
})
class Anfitrion {
  readonly m = MOV;
  readonly nombres = (id: string) => `Portafolio ${id}`;
  readonly cerrado = signal<(id: string) => boolean>(() => false);
}

describe('QueSaleQueEntra', () => {
  const pintar = (cerrado: (id: string) => boolean) => {
    const f = TestBed.createComponent(Anfitrion);
    f.componentInstance.cerrado.set(cerrado);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  };

  it('avisa, con candado, si saldría plata de un portafolio cerrado', () => {
    const el = pintar((id) => id === 'ALFA');
    const avisos = [...el.querySelectorAll('.qs-cerrado')];
    expect(avisos).toHaveLength(1);
    expect(avisos[0]!.textContent?.trim()).toBe(AVISO_SALE_DE_CERRADO);
    expect(avisos[0]!.querySelector('svg')).not.toBeNull();
    expect(avisos[0]!.closest('li')?.textContent).toContain('Portafolio ALFA');
  });

  it('a un portafolio cerrado al que entra plata, o sin cerrados, no le avisa nada', () => {
    expect(pintar((id) => id === 'BETA').querySelector('.qs-cerrado')).toBeNull();
    expect(pintar(() => false).querySelector('.qs-cerrado')).toBeNull();
  });
});
