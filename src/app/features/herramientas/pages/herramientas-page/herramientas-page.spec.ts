import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { HerramientasPage } from './herramientas-page';

/**
 * La página se monta como en la app (withComponentInputBinding): sin `data.seccion` el input llega undefined y
 * debe verse el catálogo de Comercial; con `data.seccion = 'operativo'`, el de Operativo.
 */
describe('HerramientasPage', () => {
  async function abrir(url: string): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            { path: 'herramientas', component: HerramientasPage },
            { path: 'operativo/herramientas', component: HerramientasPage, data: { seccion: 'operativo' } },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  }

  const titulos = (el: HTMLElement) => [...el.querySelectorAll('.her-card-t')].map((t) => t.textContent?.trim());

  it('sin sección en la ruta muestra Comercial', async () => {
    const el = await abrir('/herramientas');
    expect(el.querySelector('.her-migas')?.textContent).toContain('Comercial');
    expect(titulos(el)).toHaveLength(9);
    expect(titulos(el)).toContain('Balance Score Card');
  });

  it('con sección «operativo» muestra las herramientas de Operativo', async () => {
    const el = await abrir('/operativo/herramientas');
    expect(el.querySelector('.her-migas')?.textContent).toContain('Operativo');
    expect(titulos(el)).toEqual(['Guía de operaciones', 'Facturas gerenciales', 'Registro AIS']);
  });
});
