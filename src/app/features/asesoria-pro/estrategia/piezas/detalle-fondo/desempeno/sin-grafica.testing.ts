import { Component, input, output, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Grafica } from '@features/monitor/components/comunes/grafica/grafica';
import { DesempenoFondo } from './desempeno-fondo';

/** ECharts necesita canvas: en jsdom la gráfica del detalle del portafolio es una vacía con las mismas entradas. */
@Component({ selector: 'nc-mon-grafica', template: '' })
export class GraficaFalsa {
  readonly opciones = input<unknown>();
  readonly reemplazar = input(true);
  readonly lista = output<unknown>();
}

/**
 * Pinta `anfitrion` con GraficaFalsa en vez de la gráfica de DesempenoFondo. Se llama antes de pintar.
 *
 * Los archivos de pruebas comparten el entorno (Vitest sin aislar). Si otro archivo pintó antes un componente
 * que contiene a DesempenoFondo sin pasar por `configureTestingModule`, su vista compilada quedó guardada y sigue
 * apuntando al DesempenoFondo original: cambiar solo los imports de DesempenoFondo no alcanza y aparece la gráfica
 * real. Por eso se recompila todo el camino desde el anfitrión; TestBed lo deja como estaba al terminar la prueba.
 */
export function sinGraficaEnDesempeno(anfitrion: Type<unknown>): void {
  for (const componente of caminoHasta(anfitrion, DesempenoFondo)) {
    if (componente !== DesempenoFondo) TestBed.overrideComponent(componente, { set: {} });
  }
  TestBed.overrideComponent(DesempenoFondo, {
    remove: { imports: [Grafica] },
    add: { imports: [GraficaFalsa] },
  });
}

/** Los componentes standalone que llevan de `desde` a `hasta` (los dos incluidos), por sus imports. */
function caminoHasta(desde: Type<unknown>, hasta: Type<unknown>): Type<unknown>[] {
  const llega = new Map<Type<unknown>, boolean>();
  const visitar = (c: Type<unknown>): boolean => {
    if (c === hasta) {
      llega.set(c, true);
      return true;
    }
    if (llega.has(c)) return llega.get(c)!;
    llega.set(c, false);
    const resultado = importsDe(c)
      .map(visitar)
      .some((r) => r);
    llega.set(c, resultado);
    return resultado;
  };
  visitar(desde);
  return [...llega].filter(([, r]) => r).map(([c]) => c);
}

/** Los componentes que importa un componente standalone, según su definición compilada. */
function importsDe(componente: Type<unknown>): Type<unknown>[] {
  const deps = (componente as unknown as { ɵcmp?: { dependencies?: unknown } }).ɵcmp?.dependencies;
  const lista =
    typeof deps === 'function' ? (deps as () => unknown[])() : ((deps ?? []) as unknown[]);
  return lista
    .flat()
    .filter((d): d is Type<unknown> => typeof d === 'function' && Object.hasOwn(d, 'ɵcmp'));
}
