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

  it('muestra todos los indicadores de la barra de mercados, con los relacionados marcados', async () => {
    const f = TestBed.createComponent(PestanaMercado);
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const mercados = TestBed.inject(DatosEstrategia).comparables().mercados;
    const n = mercados.estado === 'ok' ? mercados.datos.length : 0;
    expect(n).toBeGreaterThan(0);
    expect(el.querySelectorAll('nc-es-indicador-mercado')).toHaveLength(n);
    expect(el.querySelectorAll('.es-ind--rel').length).toBeGreaterThan(0);
    expect(el.textContent).toContain('Su exposición');
    expect(el.textContent).toContain('Fuente: Monitor, barra de mercados');
  });
});
