import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Pesos } from '../../../../logica/estrategia/propuesta';
import type { PerfilRiesgo } from '../../../../logica/portafolios/volatilidad';
import { Calibrador } from './calibrador';

const NOMBRES: Record<string, string> = {
  SKPRO2: 'FVP Skandia PRO / FVP_SKPRO',
  SKTEMP: 'FPV Strategist Liquidez Col / FPV_ColLiquidez',
  SKAUSA: 'FPV Acciones USA / FPV_USAAcciones',
};
/** Con tres portafolios las reglas (entre 3 % y 40 % cada uno) dejan margen para moverlos */
const LISTA: Pesos = { SKPRO2: 30, SKTEMP: 30, SKAUSA: 40 };

@Component({
  imports: [Calibrador],
  template: `
    <nc-es-calibrador
      [hoy]="hoy"
      [propuesta]="propuesta()"
      [evaluar]="evaluar"
      ventana="3a"
      [perfiles]="perfiles()"
      [nombres]="nombres"
      [marcaVenta]="marcaVenta()"
      (aplicar)="aplicar($event)"
      (cerrar)="cerrado = true"
    />
  `,
})
class Anfitrion {
  readonly hoy: Pesos = LISTA;
  readonly propuesta = signal<Pesos>(LISTA);
  readonly perfiles = signal<PerfilRiesgo[]>(['moderado']);
  readonly evaluar = (p: Pesos) => p;
  readonly nombres = (id: string) => NOMBRES[id] ?? id;
  readonly marcaVenta = signal<(id: string) => boolean | null>(() => null);
  aplicados: Pesos[] = [];
  cerrado = false;
  aplicar(p: Pesos): void {
    this.aplicados.push(p);
    this.propuesta.set(p);
  }
}

describe('Calibrador', () => {
  const pintar = async () => {
    const f = TestBed.createComponent(Anfitrion);
    f.detectChanges();
    await f.whenStable();
    return f;
  };
  const limites = (el: HTMLElement) => [
    ...el.querySelectorAll<HTMLButtonElement>(
      '[role="radiogroup"][aria-label="Límite de volatilidad"] [role="radio"]',
    ),
  ];
  const limpio = (e: Element | null | undefined) => e?.textContent?.replace(/\s+/g, ' ').trim();
  const calibrar = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.ca-calibrar')!;

  it('arranca con el perfil del cliente y lista los portafolios que no se mueven', async () => {
    const el = (await pintar()).nativeElement as HTMLElement;
    expect(limpio(el.querySelector('.ca-titulo'))).toBe('Calibrar con un límite de volatilidad');
    expect(el.textContent).toContain('(3 años, la misma de la simulación)');
    const l = limites(el);
    expect(l.map((b) => limpio(b))).toEqual([
      'Conservador · hasta 3 %',
      'Moderado · de 3 % a 8,5 % · su perfil',
      'Agresivo · desde 8,5 %',
      'Otra volatilidad máxima',
    ]);
    expect(l[1]!.getAttribute('aria-checked')).toBe('true');
    expect([...el.querySelectorAll('.ca-fijos label')].map((x) => limpio(x))).toEqual([
      'FVP Skandia PRO / FVP_SKPRO (30 %)',
      'FPV Strategist Liquidez Col / FPV_ColLiquidez (30 %)',
      'FPV Acciones USA / FPV_USAAcciones (40 %)',
    ]);
    expect(calibrar(el).disabled).toBe(false);
  });

  it('una máxima fuera de rango avisa y no deja calibrar; una válida calibra y se puede deshacer', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    limites(el)[3]!.click();
    f.detectChanges();
    const campo = el.querySelector<HTMLInputElement>(
      'input[aria-label="Volatilidad máxima en %"]',
    )!;
    expect(campo.value).toBe('8,5');
    campo.value = '50';
    campo.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(el.textContent).toContain('Escribe una volatilidad entre 1 % y 40 %.');
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    expect(calibrar(el).disabled).toBe(true);

    campo.value = '4';
    campo.dispatchEvent(new Event('input'));
    f.detectChanges();
    calibrar(el).click();
    f.detectChanges();
    await f.whenStable();
    const host = f.componentInstance;
    expect(host.aplicados.length).toBe(1);
    const calibrada = host.aplicados[0]!;
    expect(Object.values(calibrada).reduce((a, b) => a + b, 0)).toBe(100);
    expect(calibrada['SKAUSA']!).toBeLessThan(40);
    const resultado = el.querySelector('[role="status"]')!;
    expect(limpio(resultado)).toMatch(/^Listo: la volatilidad pasa de .+ moviendo \d+ puntos?\./);

    [...resultado.querySelectorAll('button')].find((b) => limpio(b) === 'Deshacer')!.click();
    f.detectChanges();
    await f.whenStable();
    expect(host.aplicados[1]).toEqual(LISTA);
    expect(el.querySelector('[role="status"]')).toBeNull();
  });

  it('lo que Contigo marca sin venta queda fijo y dice por qué', async () => {
    const f = TestBed.createComponent(Anfitrion);
    f.componentInstance.marcaVenta.set((id) => (id === 'SKPRO2' ? false : true));
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const filas = [...el.querySelectorAll('.ca-fijos label')];
    expect(limpio(filas[0])).toBe(
      'FVP Skandia PRO / FVP_SKPRO (30 %) · Contigo no permite venderlo hoy',
    );
    expect(filas[0]!.querySelector<HTMLInputElement>('input')!.disabled).toBe(true);
    expect(filas[0]!.querySelector<HTMLInputElement>('input')!.checked).toBe(true);
    expect(filas[1]!.querySelector<HTMLInputElement>('input')!.disabled).toBe(false);
  });

  it('los portafolios fijos no se mueven; la X cierra el calibrador', async () => {
    const f = await pintar();
    const el = f.nativeElement as HTMLElement;
    limites(el)[0]!.click();
    const fijos = el.querySelectorAll<HTMLInputElement>('.ca-fijos input[type="checkbox"]');
    fijos[0]!.click();
    fijos[1]!.click();
    f.detectChanges();
    calibrar(el).click();
    f.detectChanges();
    await f.whenStable();
    // Con uno solo que se mueve no hay margen: no se cambia nada
    expect(f.componentInstance.aplicados).toEqual([]);
    expect(limpio(el.querySelector('[role="status"]'))).toContain(
      'Hacen falta al menos dos portafolios que se puedan mover',
    );
    el.querySelector<HTMLButtonElement>('button[aria-label="Cerrar el calibrador"]')!.click();
    expect(f.componentInstance.cerrado).toBe(true);
  });
});
