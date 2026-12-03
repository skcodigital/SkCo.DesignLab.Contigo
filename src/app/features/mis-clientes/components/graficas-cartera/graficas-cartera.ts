import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { ProyeccionCartera } from '@features/mis-clientes/components/proyeccion-cartera/proyeccion-cartera';
import {
  CLIENTES_SEGMENTO,
  EDADES,
  EVOLUCION,
  IdOportunidad,
  KPIS,
  MOVIMIENTOS,
  PRODUCTOS_POR_CLIENTE,
  TOTAL_CLIENTES,
} from '@features/mis-clientes/data/mis-clientes.mock';

/** «Mis clientes» · vista gráficas: indicadores, proyección, evolución, productos, edad, segmentos y movimientos. */
@Component({
  selector: 'nc-graficas-cartera',
  imports: [ProyeccionCartera],
  templateUrl: './graficas-cartera.html',
  styleUrl: './graficas-cartera.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GraficasCartera {
  /** Ir a la tabla, opcionalmente filtrada por una oportunidad. */
  readonly verTabla = output<IdOportunidad | null>();

  protected readonly kpis = KPIS;
  protected readonly movimientos = MOVIMIENTOS;
  protected readonly totalClientes = TOTAL_CLIENTES.toLocaleString('es-CO').replace(/,/g, '.');
  protected readonly miles = (n: number) => n.toLocaleString('es-CO').replace(/,/g, '.');
  protected readonly abs = Math.abs;

  /** Evolución: barras pareadas nuevos / perdidos con altura relativa al máximo. */
  protected readonly evolucion = (() => {
    const max = Math.max(...EVOLUCION.flatMap((e) => [e.nuevos, e.perdidos]));
    return EVOLUCION.map((e) => ({
      ...e,
      neto: e.nuevos - e.perdidos,
      altoN: (e.nuevos / max) * 100,
      altoP: (e.perdidos / max) * 100,
    }));
  })();
  protected readonly ultimo = this.evolucion[this.evolucion.length - 1];
  /** El neto cae año a año. */
  protected readonly desacelera = this.evolucion.every((e, i, a) => i === 0 || e.neto < a[i - 1].neto);

  /** Productos por cliente: tramos 1P…4P+ en una escala de un solo tono (es un orden, no categorías). */
  protected readonly productos = (() => {
    const total = PRODUCTOS_POR_CLIENTE.reduce((a, b) => a + b, 0);
    const nombres = ['1 producto (1P)', '2 productos (2P)', '3 productos (3P)', '4 productos o más (4P+)'];
    return PRODUCTOS_POR_CLIENTE.map((n, i) => ({ nombre: nombres[i], n, pct: Math.round((n / total) * 100), nivel: i + 1 }));
  })();
  protected readonly dosOMas = 100 - this.productos[0].pct;

  /** Edad: barras con altura relativa al rango más grande. */
  protected readonly edades = (() => {
    const max = Math.max(...EDADES.map((e) => e.clientes));
    return EDADES.map((e) => ({ ...e, alto: (e.clientes / max) * 100 }));
  })();

  /** Clientes por segmento: dona (r = 70) con el total al centro, como en Radiografía. 2 px de separación entre arcos. */
  protected readonly segmentos = (() => {
    const total = CLIENTES_SEGMENTO.reduce((a, b) => a + b.clientes, 0);
    const C = 2 * Math.PI * 70;
    const gap = 2;
    let off = 0;
    return CLIENTES_SEGMENTO.map((x) => {
      const L = (x.clientes / total) * C;
      const largo = Math.max(L - gap, 0.5);
      const vm = {
        nombre: x.segmento,
        n: x.clientes,
        pct: Math.round((x.clientes / total) * 100),
        /** «<1» cuando el segmento tiene clientes pero redondea a 0 %. */
        pctTexto: x.clientes > 0 && Math.round((x.clientes / total) * 100) === 0 ? '<1' : String(Math.round((x.clientes / total) * 100)),
        dash: `${largo.toFixed(2)} ${(C - largo).toFixed(2)}`,
        offset: (-off).toFixed(2),
      };
      off += L;
      return vm;
    });
  })();

  // Etiquetas accesibles de las gráficas
  protected readonly evoLabel = () =>
    this.evolucion.map((e) => `${e.anio}: ${this.miles(e.nuevos)} nuevos y ${this.miles(e.perdidos)} perdidos`).join('; ');
  protected readonly netos = () =>
    this.evolucion.map((e) => `${e.neto >= 0 ? '+' : '−'}${this.miles(Math.abs(e.neto))} en ${e.anio}`).join(', ');
  protected readonly prodLabel = () => this.productos.map((t) => `${t.nombre} ${t.pct}%`).join(', ');
  protected readonly edadLabel = () => this.edades.map((e) => `${e.rango} ${this.miles(e.clientes)}`).join(', ');
  protected readonly segLabel = () =>
    'Clientes por segmento: ' + this.segmentos.map((x) => `${x.nombre} ${this.miles(x.n)} (${x.pctTexto}%)`).join(', ') + '.';
}
