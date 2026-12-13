import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { ObjetivoRevision as Objetivo } from '../../../interfaces/valores';
import type { ObjetivoRegistrado } from '../../../logica/estrategia/objetivo-revision';
import { ObjetivoRevision } from './objetivo-revision';

const REGISTRADO: ObjetivoRegistrado = {
  objectiveId: 'obj-1',
  objectiveType: 'vivienda',
  description: 'Casa propia',
  targetAmount: 400_000_000,
  targetDate: '2030-12-31',
  status: 'activo',
};

describe('ObjetivoRevision', () => {
  let fixture: ComponentFixture<ObjetivoRevision>;
  let el: HTMLElement;
  let emitidos: (Objetivo | null)[];

  const pintar = (entradas: Record<string, unknown> = {}) => {
    fixture = TestBed.createComponent(ObjetivoRevision);
    emitidos = [];
    fixture.componentInstance.cambiar.subscribe((o) => emitidos.push(o));
    for (const [k, v] of Object.entries({ saldo: 100_000_000, hoy: '2026-11-16', ...entradas }))
      fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  };
  const boton = (texto: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes(texto),
    );
  const escribir = (selector: string, valor: string) => {
    const campo = el.querySelector<HTMLInputElement>(selector)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  it('ofrece los objetivos registrados y asocia el que se elige', () => {
    pintar({ registrados: [REGISTRADO] });
    expect(el.textContent).toContain('Sus objetivos registrados');
    expect(boton('Crear otro objetivo')).toBeDefined();
    boton('Casa propia')!.click();
    expect(emitidos.at(-1)).toEqual({
      id: 'obj-1',
      origen: 'registrado',
      tipo: 'vivienda',
      nombre: 'Casa propia',
      meta: 400_000_000,
      fecha: '2030-12-31',
    });
  });

  it('crea uno con el cliente: tipo, meta en pesos y fecha', () => {
    pintar();
    boton('Crear un objetivo con el cliente')!.click();
    fixture.detectChanges();
    const educacion = [...el.querySelectorAll<HTMLButtonElement>('[role=radio]')].find(
      (b) => b.textContent?.trim() === 'Educación',
    )!;
    educacion.click();
    fixture.detectChanges();
    expect(educacion.getAttribute('aria-checked')).toBe('true');
    escribir('nc-es-campo-pesos input', '300.000.000');
    escribir('input[type=date]', '2031-06-30');
    boton('Asociar este objetivo')!.click();
    const o = emitidos.at(-1)!;
    expect(o.id).toMatch(/^nuevo-/);
    expect(o).toMatchObject({
      origen: 'nuevo',
      tipo: 'educacion',
      nombre: 'Educación',
      meta: 300_000_000,
      fecha: '2031-06-30',
    });
  });

  it('con el objetivo asociado muestra el avance frente a la meta y el plazo; se puede quitar', () => {
    pintar({
      objetivo: {
        id: 'nuevo-1',
        origen: 'nuevo',
        tipo: 'educacion',
        nombre: 'Universidad',
        meta: 400_000_000,
        fecha: '2031-06-30',
      },
    });
    const texto = el.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(texto).toContain('Universidad');
    expect(texto).toContain('· Educación');
    expect(texto).toContain(
      'Hoy tiene $100 M en los contratos marcados: el 25 % de la meta de $400 M.',
    );
    expect(texto).toContain('Le faltan $300 M.');
    expect(texto).toContain('faltan 4 años y 7 meses, mediano plazo (3 a 7 años).');
    expect(texto).toContain('Queda en esta conversación.');
    el.querySelector<HTMLButtonElement>('[aria-label="Quitar el objetivo"]')!.click();
    expect(emitidos.at(-1)).toBeNull();
  });

  it('en solo lectura no se crea ni se quita', () => {
    pintar({ soloLectura: true });
    expect(boton('Crear un objetivo con el cliente')!.disabled).toBe(true);
    fixture.componentRef.setInput('objetivo', {
      id: 'x',
      origen: 'nuevo',
      tipo: 'otro',
      nombre: 'Otro',
      meta: null,
      fecha: null,
    });
    fixture.detectChanges();
    expect(el.querySelector('[aria-label="Quitar el objetivo"]')).toBeNull();
    expect(el.textContent).toContain('Sin meta en pesos.');
    expect(el.textContent).toContain('Sin fecha.');
  });
});
