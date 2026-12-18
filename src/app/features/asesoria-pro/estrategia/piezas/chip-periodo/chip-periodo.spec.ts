import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Ventana } from '../../logica/portafolios/ventana';
import { ChipPeriodo } from './chip-periodo';

const DOCE: Ventana = {
  texto: '12 meses',
  fechas: '17 de nov de 2025 – 13 de nov de 2026',
  otra: false,
  ayuda: 'El periodo elegido',
};
const CONTIGO: Ventana = {
  texto: 'Contigo · 12 meses',
  fechas: 'corte 13 de nov de 2026',
  otra: true,
  ayuda: 'La ventana de Contigo',
};

@Component({
  imports: [ChipPeriodo],
  template: `<nc-es-chip-periodo [v]="v()" [que]="que()" />`,
})
class Anfitrion {
  readonly v = signal(DOCE);
  readonly que = signal<string | undefined>(undefined);
}

describe('ChipPeriodo', () => {
  it('el periodo elegido va neutro y otra ventana cambia de aspecto, con su prefijo', async () => {
    const f = TestBed.createComponent(Anfitrion);
    f.detectChanges();
    await f.whenStable();
    const chip = (f.nativeElement as HTMLElement).querySelector<HTMLElement>('nc-es-chip-periodo')!;
    const texto = () => chip.textContent?.replace(/\s+/g, ' ').trim();
    expect(texto()).toBe('12 meses · 17 de nov de 2025 – 13 de nov de 2026');
    expect(chip.title).toBe('El periodo elegido');
    expect(chip.classList.contains('otra')).toBe(false);

    f.componentInstance.v.set(CONTIGO);
    f.componentInstance.que.set('TIR');
    f.detectChanges();
    await f.whenStable();
    expect(chip.classList.contains('otra')).toBe(true);
    expect(chip.title).toBe('La ventana de Contigo');
    expect(texto()).toContain('TIR');
    expect(texto()).toContain('Contigo · 12 meses');
    expect(texto()).toContain('corte 13 de nov de 2026');
  });
});
