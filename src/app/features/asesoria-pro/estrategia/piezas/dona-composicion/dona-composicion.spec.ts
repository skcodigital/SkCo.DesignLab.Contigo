import { TestBed } from '@angular/core/testing';
import { composicionCliente } from '../../logica/portafolios/composicion-cliente';
import { DonaComposicion } from './dona-composicion';

describe('DonaComposicion · la torta de «En qué está invertido»', () => {
  const c = composicionCliente(
    [
      {
        numero: '1',
        nombre: 'Contrato uno',
        portafolios: [
          { id: 'A', saldo: 3_000_000, nombre: 'Portafolio A' },
          { id: 'B', saldo: 1_000_000, nombre: 'Portafolio B' },
        ],
      },
    ],
    new Map(),
    'portafolio',
  );

  const pintar = (activa: string | null, conPesos = true) => {
    const f = TestBed.createComponent(DonaComposicion);
    f.componentRef.setInput('c', c);
    f.componentRef.setInput('activa', activa);
    f.componentRef.setInput('conPesos', conPesos);
    f.detectChanges();
    return f;
  };

  it('sin parte activa, el centro dice el saldo y en cuántos portafolios', () => {
    const el = pintar(null).nativeElement as HTMLElement;
    expect(el.querySelector('.es-dona-total')?.textContent?.trim()).toBe('$4 M');
    expect(el.querySelector('.es-dona-en')?.textContent?.trim()).toBe('en 2 portafolios');
    expect(el.querySelectorAll('path.es-dona-t')).toHaveLength(2);
  });

  it('con una parte activa, el centro dice su porcentaje y su nombre, y apaga las demás', () => {
    const el = pintar('A').nativeElement as HTMLElement;
    expect(el.querySelector('.es-dona-pct')?.textContent?.trim()).toMatch(/^75,0\s?%$/);
    expect(el.querySelector('.es-dona-nom')?.textContent?.trim()).toBe('Portafolio A');
    const opacidades = [...el.querySelectorAll('path.es-dona-t')].map((p) =>
      p.getAttribute('fill-opacity'),
    );
    expect(opacidades).toEqual(['1', '0.3']);
  });

  it('sin pesos (aportes futuros) no muestra el saldo', () => {
    const el = pintar(null, false).nativeElement as HTMLElement;
    expect(el.querySelector('.es-dona-total')).toBeNull();
  });

  it('al pasar el cursor por una tajada avisa cuál es', () => {
    const f = pintar(null);
    const vistas: (string | null)[] = [];
    f.componentInstance.activar.subscribe((id) => vistas.push(id));
    const tajadas = (f.nativeElement as HTMLElement).querySelectorAll('path.es-dona-t');
    tajadas[1].dispatchEvent(new MouseEvent('mouseenter'));
    tajadas[1].dispatchEvent(new MouseEvent('mouseleave'));
    expect(vistas).toEqual(['B', null]);
  });
});
