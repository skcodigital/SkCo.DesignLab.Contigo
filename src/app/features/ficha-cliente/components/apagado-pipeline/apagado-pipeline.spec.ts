import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UiStore } from '@core/state/ui.store';
import { HOY_PIPELINE } from '@features/ficha-cliente/constants/pipeline';
import { FuncionPipelineId } from '@features/ficha-cliente/interfaces/pipeline';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApagadoPipeline } from './apagado-pipeline';

const texto = (el: Element | null): string => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

function crear(hoy: Date): ComponentFixture<ApagadoPipeline> {
  TestBed.configureTestingModule({ providers: [{ provide: HOY_PIPELINE, useValue: () => hoy }] });
  const f = TestBed.createComponent(ApagadoPipeline);
  f.detectChanges();
  return f;
}

const raiz = (f: ComponentFixture<ApagadoPipeline>): HTMLElement => f.nativeElement as HTMLElement;
const continuar = (f: ComponentFixture<ApagadoPipeline>): HTMLButtonElement | null =>
  raiz(f).querySelector<HTMLButtonElement>('.ap-pipeline');

describe('ApagadoPipeline antes del apagado', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('dice por qué, cuándo y cuántos días faltan', () => {
    const f = crear(new Date(2026, 11, 4, 10, 30));
    expect(texto(raiz(f).querySelector('h2'))).toBe('Pipeline se despide');
    expect(texto(raiz(f).querySelector('.ap-fecha'))).toBe('A partir del 15 de enero de 2027Faltan 42 días');
    expect(texto(raiz(f).querySelector('#ap-desc'))).toContain('coyuntura global de ciberseguridad');
    expect(texto(raiz(f).querySelector('#ap-desc'))).toContain('todo lo que hacías allí ya está en Contigo');
  });

  it('muestra dónde está en Contigo cada función de Pipeline', () => {
    const f = crear(new Date(2026, 11, 4));
    const funciones = Array.from(raiz(f).querySelectorAll('.ap-f-tit')).map(texto);
    expect(funciones).toEqual([
      'Movimientos',
      'Detalle de aportes',
      'Saldos a otras fechas',
      'Beneficio de permanencia',
      'Rentabilidades',
    ]);
    expect(texto(raiz(f).querySelector('[data-funcion="saldos-fechas"] .ap-f-ruta'))).toContain(
      'Composición y saldos',
    );
  });

  it('deja continuar a Pipeline solo después de 8 segundos', () => {
    const f = crear(new Date(2026, 11, 4));
    let continuo = false;
    f.componentInstance.continuar.subscribe(() => (continuo = true));

    expect(continuar(f)?.disabled).toBe(true);
    expect(texto(raiz(f).querySelector('.ap-cuenta'))).toBe('8');

    vi.advanceTimersByTime(7000);
    f.detectChanges();
    expect(continuar(f)?.disabled).toBe(true);
    expect(texto(raiz(f).querySelector('.ap-cuenta'))).toBe('1');

    vi.advanceTimersByTime(1000);
    f.detectChanges();
    expect(continuar(f)?.disabled).toBe(false);
    expect(raiz(f).querySelector('.ap-cuenta')).toBeNull();
    expect(texto(raiz(f).querySelector('[aria-live]'))).toBe('Ya puedes continuar a Pipeline.');

    continuar(f)?.click();
    expect(continuo).toBe(true);
  });

  it('cada función lleva a Contigo sin esperar; Escape, la X y «¡Listo, sigo en Contigo!» cierran', () => {
    const f = crear(new Date(2026, 11, 4));
    const elegidas: FuncionPipelineId[] = [];
    let cierres = 0;
    f.componentInstance.ir.subscribe((id) => elegidas.push(id));
    f.componentInstance.cerrar.subscribe(() => cierres++);

    raiz(f).querySelector<HTMLButtonElement>('[data-funcion="aportes"]')?.click();
    expect(elegidas).toEqual(['aportes']);

    raiz(f).querySelector('.ap-velo')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    raiz(f).querySelector<HTMLButtonElement>('.ap-x')?.click();
    raiz(f).querySelector<HTMLButtonElement>('.ap-ok')?.click();
    expect(cierres).toBe(3);
  });

  it('bloquea el scroll de la página mientras está abierta', () => {
    const f = crear(new Date(2026, 11, 4));
    const ui = TestBed.inject(UiStore);
    expect(ui.activo('pp-md-abierta')).toBe(true);
    f.destroy();
    expect(ui.activo('pp-md-abierta')).toBe(false);
  });
});

describe('ApagadoPipeline desde el 15 de enero', () => {
  it('dice que ya no está disponible y no ofrece continuar', () => {
    const f = crear(new Date(2027, 0, 15, 8, 0));
    expect(texto(raiz(f).querySelector('h2'))).toBe('Pipeline ya se despidió');
    expect(texto(raiz(f).querySelector('.ap-fecha'))).toBe('Desde el 15 de enero de 2027');
    expect(continuar(f)).toBeNull();
    expect(raiz(f).querySelectorAll('.ap-f').length).toBe(5);
  });
});
