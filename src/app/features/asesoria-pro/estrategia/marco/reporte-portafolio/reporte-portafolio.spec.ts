import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EstrategiaStore } from '../../state/estrategia.store';
import { ReportePortafolio } from './reporte-portafolio';
import { indiceDeTasa } from '../../logica/estrategia/reporte-portafolio';

describe('ReportePortafolio', () => {
  let store: EstrategiaStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [ReportePortafolio] });
    store = TestBed.inject(EstrategiaStore);
    store.reiniciar();
    store.crearMision('revision-periodica');
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.querySelectorAll('nc-reporte-pdf').forEach((n) => n.remove());
    document.documentElement.classList.remove('nc-imprimiendo-reporte');
  });

  it('la tarjeta de documentos descarga el reporte de revisión con resumen, portafolios, TIR por periodo y movimientos', async () => {
    vi.useFakeTimers();
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const f = TestBed.createComponent(ReportePortafolio);
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.rpo-card-tx b')?.textContent).toContain('Reporte de la composición actual');
    expect(el.querySelector('.rpo-card-tx small')?.textContent).toMatch(/^Últimos 12 meses · del .+ al .+/);

    el.querySelector<HTMLButtonElement>('.rpo-descargar')!.click();
    f.detectChanges();
    expect(document.documentElement.classList.contains('nc-imprimiendo-reporte')).toBe(true);
    await vi.advanceTimersByTimeAsync(100);
    expect(print).toHaveBeenCalled();

    const doc = document.querySelector('.rpo-doc') ?? el.querySelector('.rpo-doc');
    const texto = doc?.textContent ?? '';
    for (const t of ['Resumen', 'En qué está invertido', 'Tus portafolios', 'TIR por periodo', 'Aportes y retiros del periodo'])
      expect(texto).toContain(t);
    expect(doc!.querySelectorAll('.rpo-num tbody tr').length).toBeGreaterThan(0);
    const kpis = [...doc!.querySelectorAll('.rpo-kpis div')].map((x) => x.textContent ?? '');
    expect(kpis[0]).toContain('Saldo');
    expect(kpis[2]).toMatch(/IPC [+−]/);
    expect(kpis[3]).toMatch(/\d+,\d+% EA/);
    expect(doc!.querySelectorAll('.rpo-destacados li').length).toBe(3);
    // La lista de aportes y retiros, uno por día, tipo y contrato
    const movimientos = [...doc!.querySelectorAll('.rpo-bloque')].at(-1)!.querySelectorAll('tbody tr');
    expect(movimientos.length).toBeGreaterThan(0);
  });

  it('lleva la inflación anual de cada día a un índice que arranca en 100', () => {
    const i = indiceDeTasa([
      { fecha: '2025-01-01', valor: 5 },
      { fecha: '2026-01-01', valor: 5 },
    ]);
    expect(i[0]!.valor).toBe(100);
    expect(i[1]!.valor).toBeCloseTo(105, 5);
  });
});
