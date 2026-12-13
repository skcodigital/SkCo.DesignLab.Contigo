import { Component, input, output, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Grafica } from '@features/monitor/components/comunes/grafica/grafica';
import type { FondoAbierto } from '../../logica/estrategia/detalle-fondo';
import { DesempenoFondo } from './desempeno/desempeno-fondo';
import { DetalleFondo } from './detalle-fondo';

/** ECharts necesita canvas: la gráfica se reemplaza por una vacía con las mismas entradas */
@Component({ selector: 'nc-mon-grafica', template: '' })
class GraficaFalsa {
  readonly opciones = input<unknown>();
  readonly reemplazar = input(true);
  readonly lista = output<unknown>();
}

const PRO: FondoAbierto = {
  id: 'SKPRO2',
  nombre: 'FVP Skandia PRO / FVP_SKPRO',
  producto: null,
  delCliente: { saldo: 131_200_000, pct: 23, tirPct: null, periodoTir: 'en los últimos 12 meses' },
};

@Component({
  imports: [DetalleFondo],
  template: `
    <button type="button" class="abre" (click)="abierto.set(fondo)">Abrir</button>
    <nc-es-detalle-fondo [abierto]="abierto()" (cerrar)="cerrar()" />
  `,
})
class Anfitrion {
  readonly fondo = PRO;
  readonly abierto = signal<FondoAbierto | null>(null);
  cierres = 0;
  cerrar(): void {
    this.cierres++;
    this.abierto.set(null);
  }
}

describe('DetalleFondo', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Anfitrion], providers: [provideRouter([])] });
    TestBed.overrideComponent(DesempenoFondo, {
      remove: { imports: [Grafica] },
      add: { imports: [GraficaFalsa] },
    });
  });
  afterEach(() => document.querySelectorAll('.dfo-velo').forEach((v) => v.remove()));

  const abrir = async () => {
    const f = TestBed.createComponent(Anfitrion);
    f.detectChanges();
    await f.whenStable();
    const boton = (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.abre')!;
    boton.focus();
    boton.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return { f, boton };
  };
  const dialogo = () => document.querySelector<HTMLElement>('[role="dialog"]');
  const limpio = (e: Element | null) => e?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  it('cerrado no pinta nada; abierto va al body con su título, «Lo tiene hoy» y el foco en «Desempeño»', async () => {
    const f = TestBed.createComponent(Anfitrion);
    f.detectChanges();
    await f.whenStable();
    expect(dialogo()).toBeNull();
    f.destroy();

    await abrir();
    const d = dialogo()!;
    expect(d.closest('.dfo-velo')?.parentElement).toBe(document.body);
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(limpio(d.querySelector('h2'))).toBe('FVP Skandia PRO / FVP_SKPRO Lo tiene hoy');
    const pestanas = [...d.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    expect(pestanas.map((p) => limpio(p))).toEqual(['Desempeño', 'En qué invierte']);
    expect(document.activeElement).toBe(pestanas[0]);
    // La línea del cliente lleva al Monitor (no al navegador)
    expect(limpio(d.querySelector('.df-cliente span'))).toBe(
      'En los contratos marcados tiene $131,2 M (23 % de lo marcado).',
    );
    const enlace = d.querySelector<HTMLAnchorElement>('a[href="/ficha/monitor"]');
    expect(limpio(enlace)).toBe('Sus aportes y su precio promedio en el Monitor');
    expect(enlace?.target).toBe('_blank');
    expect(limpio(d)).toContain('Cómo le fue en cada ventana');
  });

  it('cambia el periodo y la pestaña: «En qué invierte» trae la ficha guardada', async () => {
    const { f } = await abrir();
    const d = dialogo()!;
    const periodo = [...d.querySelectorAll<HTMLButtonElement>('[role="radio"]')].find(
      (b) => limpio(b) === '24 m',
    )!;
    periodo.click();
    f.detectChanges();
    await f.whenStable();
    expect(periodo.getAttribute('aria-checked')).toBe('true');
    expect(limpio(d)).toContain('24 meses');

    // La tabla de ventanas cambia de dato
    const caida = [
      ...d.querySelectorAll<HTMLButtonElement>('[aria-label="Dato de la tabla"] [role="radio"]'),
    ].find((b) => limpio(b) === 'Máxima caída')!;
    caida.click();
    f.detectChanges();
    await f.whenStable();
    expect(caida.getAttribute('aria-checked')).toBe('true');
    expect(limpio(d.querySelector('.tc-ayuda'))).toMatch(/^La mayor caída de /);

    d.querySelectorAll<HTMLButtonElement>('[role="tab"]')[1]!.click();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(d.querySelectorAll('[role="tab"]')[1]!.getAttribute('aria-selected')).toBe('true');
    expect(limpio(d)).toContain('Claves para la conversación');
    expect(limpio(d)).toContain('Clases de activo');
  });

  it('Escape cierra solo el detalle (no llega al journey) y el foco vuelve a donde estaba', async () => {
    const { f, boton } = await abrir();
    let enDocumento = 0;
    const oir = () => enDocumento++;
    document.addEventListener('keydown', oir);
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    document.removeEventListener('keydown', oir);
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.cierres).toBe(1);
    expect(enDocumento).toBe(0);
    expect(dialogo()).toBeNull();
    expect(document.activeElement).toBe(boton);
  });

  it('el clic en el velo cierra; el clic dentro de la caja no', async () => {
    const { f } = await abrir();
    dialogo()!.click();
    expect(f.componentInstance.cierres).toBe(0);
    document.querySelector<HTMLElement>('.dfo-velo')!.click();
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.cierres).toBe(1);
    expect(dialogo()).toBeNull();
  });
});
