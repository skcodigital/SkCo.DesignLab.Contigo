import { ComponentFixture, TestBed } from '@angular/core/testing';
import { type FilaContrato, programaDe } from '../../../logica/estrategia/parte-cliente';
import { SelectorContratos } from './selector-contratos';

const filas: FilaContrato[] = [
  { numero: '1', producto: 'MFUND', nombre: 'Ahorro', saldo: 300, seleccionable: true },
  { numero: '2', producto: 'FIC', nombre: null, saldo: 100, seleccionable: true },
  {
    numero: '3',
    producto: 'CES',
    nombre: 'Cesantías',
    saldo: 100,
    seleccionable: false,
    motivo: 'Se ve para el contexto: esta revisión no explora alternativas en este producto.',
  },
];

describe('SelectorContratos', () => {
  let fixture: ComponentFixture<SelectorContratos>;
  let el: HTMLElement;
  let emitidos: string[][];

  const pintar = (entradas: Record<string, unknown>) => {
    fixture = TestBed.createComponent(SelectorContratos);
    emitidos = [];
    fixture.componentInstance.cambiar.subscribe((m) => emitidos.push(m));
    for (const [k, v] of Object.entries({ filas, marcados: ['1'], ...entradas }))
      fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    el = fixture.nativeElement as HTMLElement;
  };
  const check = (nombre: RegExp) =>
    [...el.querySelectorAll<HTMLInputElement>('input[type=checkbox]')].find((c) =>
      nombre.test(c.getAttribute('aria-label') ?? ''),
    )!;
  const boton = (texto: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes(texto),
    );

  it('cada contrato voluntario tiene su check; las cesantías se ven sin check y con el motivo', () => {
    pintar({});
    expect(el.querySelectorAll('input[type=checkbox]').length).toBe(2);
    expect(check(/Ahorro/).checked).toBe(true);
    expect(check(/contrato 2/).checked).toBe(false);
    const nombres = [...el.querySelectorAll('.sc-nombre')].map((n) => n.textContent?.trim());
    expect(nombres).toContain('Cesantías');
    expect(el.textContent).toContain('no explora alternativas en este producto');
    // 1 de 2 marcables, con el saldo marcado
    expect(el.querySelector('.sc-resumen')?.textContent).toContain('1 de 2');
  });

  it('marcar y desmarcar avisa la nueva selección', () => {
    pintar({});
    check(/contrato 2/).click();
    expect(emitidos.at(-1)).toEqual(['1', '2']);
    check(/Ahorro/).click();
    expect(emitidos.at(-1)).toEqual([]);
    boton('Marcar todos')!.click();
    expect(emitidos.at(-1)).toEqual(['1', '2']);
  });

  it('en solo lectura no se puede cambiar', () => {
    pintar({ soloLectura: true });
    expect(check(/Ahorro/).disabled).toBe(true);
    expect(boton('Marcar todos')).toBeUndefined();
  });

  it('el programa se ve junto al producto, con su fuente en el título', () => {
    pintar({
      filas: [
        { ...filas[0]!, programa: { nombre: 'Plan individual', ayuda: 'Programa del contrato' } },
      ],
    });
    const programa = el.querySelector('.sc-programa');
    expect(programa?.textContent?.trim()).toBe('Plan individual');
    expect(programa?.getAttribute('title')).toBe('Programa del contrato');
  });
});

describe('programa del contrato', () => {
  it('el nombre que trae Contigo; sin él, individual o institucional; sin eso, el código del plan', () => {
    expect(programaDe('PLAN INDIVIDUAL', 'SKUN', 'individual')?.nombre).toBe('Plan individual');
    expect(programaDe(null, 'SKUN', 'institucional')?.nombre).toBe('Programa institucional');
    expect(programaDe(undefined, 'SKUN')?.nombre).toBe('Plan SKUN');
    expect(programaDe(undefined, null)).toBeNull();
  });
});
