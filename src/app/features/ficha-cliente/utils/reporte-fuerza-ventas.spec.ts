import { REPORTE_FV_MF } from '@features/ficha-cliente/data/reporte-fv.mock';
import { reporteFuerzaVentasHtml, reporteFuerzaVentasNuevoHtml, TITULO_REPORTE_FV } from './reporte-fuerza-ventas';

describe('reporteFuerzaVentasHtml', () => {
  const doc = () =>
    new DOMParser().parseFromString(reporteFuerzaVentasHtml({ ...REPORTE_FV_MF, logo: 'https://x/logo.svg' }), 'text/html');

  it('trae las secciones del reporte de Contigo', () => {
    const titulos = [...doc().querySelectorAll('h2')].map((h) => h.textContent);
    expect(doc().querySelector('h1')?.textContent).toBe(TITULO_REPORTE_FV);
    expect(titulos).toEqual([
      'Información Básica del Cliente',
      'Información Financial Planner',
      'Información Contrato',
      'Distribución para Futuros Aportes',
      'Rentabilidad Efectiva Anual (E.A) del Contrato',
      'Rentabilidad Efectiva Anual (E.A) Actual del Contrato, desde su inicio.',
      'Composición Actual de Inversiones',
      'Últimos 5 movimientos',
    ]);
  });

  it('usa los datos del contrato de la ficha', () => {
    const texto = doc().body.textContent ?? '';
    expect(texto).toContain('100000063061');
    expect(texto).toContain('Skandia Capital + Seguro');
    expect(texto).toContain('$52.732.191');
  });

  it('marca los portafolios no disponibles y trae a lo sumo 5 movimientos', () => {
    const d = doc();
    expect(d.querySelectorAll('td.no').length).toBe(REPORTE_FV_MF.portafolios.filter((p) => !p.disponible).length);
    const movs = [...d.querySelectorAll('section')].find((s) => s.textContent?.includes('Últimos 5 movimientos'))!;
    expect(movs.querySelectorAll('tbody tr').length).toBeLessThanOrEqual(5);
  });

  it('escapa el texto', () => {
    const html = reporteFuerzaVentasHtml({ ...REPORTE_FV_MF, logo: 'x', cliente: [{ etiqueta: 'Nombre', valor: '<b>x</b>' }] });
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
  });
});

describe('reporteFuerzaVentasNuevoHtml', () => {
  const doc = (html: string) => new DOMParser().parseFromString(html, 'text/html');
  const datos = { ...REPORTE_FV_MF, logo: 'https://x/logo.svg' };
  const textos = (d: Document, sel: string) => [...d.querySelectorAll(sel)].map((e) => e.textContent?.trim());

  it('lleva la cabecera del diseño nuevo, con el logo y sin frase', () => {
    const cab = doc(reporteFuerzaVentasNuevoHtml(datos)).querySelector('.cab');
    expect(cab?.querySelector('img')?.getAttribute('alt')).toBe('Skandia');
    expect(cab?.textContent?.trim()).toBe('');
  });

  it('trae la misma información que el reporte antiguo: títulos, cabeceras de tabla y celdas', () => {
    const antiguo = doc(reporteFuerzaVentasHtml(datos));
    const nuevo = doc(reporteFuerzaVentasNuevoHtml(datos));
    expect(textos(nuevo, 'h1')).toEqual(textos(antiguo, 'h1'));
    expect(textos(nuevo, 'h2')).toEqual(textos(antiguo, 'h2'));
    expect(textos(nuevo, 'th[scope="col"]')).toEqual(textos(antiguo, 'th[scope="col"]'));
    const sinMarca = (x: (string | undefined)[]) => x.map((c) => c?.replace('▲', ''));
    expect(textos(nuevo, 'dd')).toEqual(textos(antiguo, '.datos td'));
    expect(textos(nuevo, 'dt')).toEqual(textos(antiguo, '.datos th').map((x) => `${x}:`));
    expect(sinMarca(textos(nuevo, 'table td'))).toEqual(textos(antiguo, '.grilla td'));
  });

  it('marca con alerta los portafolios no disponibles', () => {
    const d = doc(reporteFuerzaVentasNuevoHtml(datos));
    expect(d.querySelectorAll('tr.alerta').length).toBe(REPORTE_FV_MF.portafolios.filter((p) => !p.disponible).length);
  });

  it('escapa el texto', () => {
    const html = reporteFuerzaVentasNuevoHtml({ ...datos, cliente: [{ etiqueta: 'Nombre', valor: '<b>x</b>' }] });
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
  });
});
