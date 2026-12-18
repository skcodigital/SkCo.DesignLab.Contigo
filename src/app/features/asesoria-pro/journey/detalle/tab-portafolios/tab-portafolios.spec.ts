import { TestBed } from '@angular/core/testing';
import { contratoPorId } from '../../../data/contratos.mock';
import { TabPortafolios } from './tab-portafolios';

describe('Acompañamiento al retirar · pestaña Portafolios', () => {
  const pintar = (id: string) => {
    const f = TestBed.createComponent(TabPortafolios);
    f.componentRef.setInput('contrato', contratoPorId(id));
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  };
  /** El nombre de cada fila, sin el perfil que oye el lector de pantalla */
  const nombres = (el: HTMLElement) =>
    [...el.querySelectorAll('tbody tr td:first-child')].map((td) =>
      (td.textContent ?? '').replace(/^\s*Perfil \p{L}+\.\s*/u, '').trim(),
    );

  it('los principales primero, por la clasificación, el perfil y el nombre comercial del catálogo, no por saldo', () => {
    // En «Mi ahorro» el de más saldo es Nuevas Tecnología; los abiertos conservadores van primero y, con el mismo
    // perfil, por nombre sin el prefijo FPV/FVP (Skandia PRO antes que Strategist; Acciones Nuevas antes que Acciones USA)
    expect(nombres(pintar('ahorro'))).toEqual([
      'FVP Skandia PRO / FVP_SKPRO',
      'FPV Strategist Liquidez Col / FPV_ColLiquidez',
      'FPV Acciones Nuevas Tecnología / FPV_GloNuevTecs',
      'FPV Acciones USA / FPV_USAAcciones',
    ]);
    // Los especiales van después de los abiertos
    expect(nombres(pintar('finca'))).toEqual([
      'FPV Strategist Liquidez Col / FPV_ColLiquidez',
      'FPV Especial Inmoval / FPV_ColInmoval',
    ]);
  });

  it('cada portafolio lleva el punto de su perfil, con el nombre del perfil, y la tabla su leyenda', () => {
    const el = pintar('ahorro');
    const puntos = [...el.querySelectorAll<HTMLElement>('tbody nc-es-punto-perfil i')];
    expect(puntos.map((p) => p.title)).toEqual([
      'Perfil conservador',
      'Perfil conservador',
      'Perfil agresivo',
      'Perfil agresivo',
    ]);
    expect(el.querySelector('tbody td')?.textContent).toContain('Perfil conservador.');
    expect(el.textContent?.replace(/\s+/g, ' ')).toContain(
      'Color según el perfil del portafolio: Conservador Moderado Agresivo',
    );
  });
});
