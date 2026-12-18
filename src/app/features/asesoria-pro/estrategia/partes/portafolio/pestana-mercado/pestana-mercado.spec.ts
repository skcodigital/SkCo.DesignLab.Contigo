import { TestBed } from '@angular/core/testing';
import { DatosEstrategia } from '../../../state/datos-estrategia';
import { EstrategiaStore } from '../../../state/estrategia.store';
import { PestanaMercado } from './pestana-mercado';

describe('PestanaMercado · todos los indicadores en «Ver detalle»', () => {
  beforeEach(() => {
    localStorage.clear();
    const store = TestBed.inject(EstrategiaStore);
    store.reiniciar();
    store.crearMision('revision-periodica');
  });

  it('muestra «El mercado que lo toca» con sus grupos y debajo solo los otros indicadores, sin repetir', async () => {
    const f = TestBed.createComponent(PestanaMercado);
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const mercados = TestBed.inject(DatosEstrategia).comparables().mercados;
    const n = mercados.estado === 'ok' ? mercados.datos.length : 0;
    expect(n).toBeGreaterThan(0);
    const secciones = el.querySelectorAll('nc-es-seccion');
    expect(secciones).toHaveLength(2);
    // Arriba, «El mercado que lo toca» con los grupos (anillo del % y la razón), como estaba en la página
    expect(secciones[0].textContent).toContain('El mercado que lo toca');
    expect(secciones[0].querySelectorAll('.es-mr-grupo').length).toBeGreaterThan(0);
    // Debajo, solo los que no se relacionan: entre las dos secciones cada indicador sale una sola vez
    expect(secciones[1].textContent).toContain('Otros indicadores del mercado');
    const arriba = secciones[0].querySelectorAll('nc-es-indicador-mercado').length;
    const abajo = secciones[1].querySelectorAll('nc-es-indicador-mercado').length;
    expect(abajo).toBeGreaterThan(0);
    expect(arriba + abajo).toBe(n);
    expect(el.querySelectorAll('.es-ind--rel')).toHaveLength(0);
    expect(el.textContent).not.toContain('Su exposición');
    expect(el.textContent).toContain('Fuente: Monitor, barra de mercados');
  });
});
