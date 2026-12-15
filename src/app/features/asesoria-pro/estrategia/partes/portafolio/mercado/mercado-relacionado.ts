import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { Comparable, SerieComparable } from '../../../interfaces/contigo';
import {
  CONSULTANDO_MERCADO,
  esRelacionado,
  ETIQUETA_RELACION,
  fechasMercado,
  FUENTE_MERCADO,
  medidorMercado,
  NOTA_RELACION,
  textoSinMercado,
  textoSinRelacion,
  vistaMercado,
} from '../../../logica/estrategia/mercado';
import type { ExposicionCliente } from '../../../logica/estrategia/relacion-mercado';
import { Cargando } from '../../../piezas/cargando/cargando';
import { Etiqueta } from '../../../piezas/etiqueta/etiqueta';
import { Fuente } from '../../../piezas/fuente/fuente';
import { SinDato } from '../../../piezas/sin-dato/sin-dato';
import { CasosEstrategia } from '../../../state/casos-estrategia';
import { DatosEstrategia } from '../../../state/datos-estrategia';
import { IndicadorMercado } from './indicador-mercado';

/**
 * El mercado que toca al cliente (MercadoRelacionado de WN): los indicadores de la barra de mercados de Monitor
 * agrupados por la exposición que los relaciona. `completo`: todos los indicadores, con los relacionados marcados (la
 * pestaña Mercado del panel de detalle). Es una relación por exposición, no una causa; nada es en tiempo real.
 */
@Component({
  selector: 'nc-es-mercado-relacionado',
  imports: [Cargando, IndicadorMercado, Etiqueta, Fuente, SinDato],
  templateUrl: './mercado-relacionado.html',
  styleUrl: './mercado-relacionado.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MercadoRelacionado {
  private readonly datos = inject(DatosEstrategia);
  private readonly casos = inject(CasosEstrategia);

  readonly exposicion = input.required<ExposicionCliente | null>();
  /** Todos los indicadores, no solo los relacionados (pestaña Mercado del panel) */
  readonly completo = input(false);
  /** Solo los indicadores que no se relacionan con su exposición (debajo de «El mercado que lo toca», sin repetir) */
  readonly soloOtros = input(false);

  protected readonly etiquetaRelacion = ETIQUETA_RELACION;
  protected readonly notaRelacion = NOTA_RELACION;
  protected readonly fuente = FUENTE_MERCADO;
  protected readonly sinRelacion = textoSinRelacion();
  protected readonly consultandoTexto = CONSULTANDO_MERCADO;
  /** Con las demoras del prototipo, mientras llegan los indicadores de Monitor */
  protected readonly consultando = computed(() => this.casos.consultando('mercado'));

  private readonly mercados = computed(() => this.datos.comparables().mercados);
  /** Por qué no se ven los indicadores; null si llegaron */
  protected readonly sinMercado = computed(() =>
    this.mercados().estado === 'ok' ? null : textoSinMercado(this.mercados()),
  );
  protected readonly todos = computed<Comparable[]>(() => {
    const m = this.mercados();
    return m.estado === 'ok' ? m.datos : [];
  });
  protected readonly vista = computed(() =>
    vistaMercado(this.todos(), this.exposicion(), this.completo() || this.soloOtros()),
  );
  protected readonly grupos = computed(() =>
    this.vista().grupos.map((g) => ({ ...g, medidor: medidorMercado(g.pct) })),
  );
  /** Los indicadores que no se relacionan con la exposición */
  protected readonly otros = computed(() =>
    this.todos().filter((c) => !esRelacionado(this.vista().relaciones, c)),
  );
  /** La serie del último año de cada indicador que se ve (solo las que llegaron) */
  private readonly series = computed(() => {
    const { desde, hasta } = fechasMercado(this.datos.hoy);
    const m = new Map<string, SerieComparable>();
    for (const c of this.vista().visibles) {
      const s = this.datos.serieMercado(c.id, desde, hasta);
      if (s.estado === 'ok') m.set(c.id, s.datos);
    }
    return m;
  });

  protected serie(id: string): SerieComparable | null {
    return this.series().get(id) ?? null;
  }

  protected relacionado(c: Comparable): boolean {
    return esRelacionado(this.vista().relaciones, c);
  }
}
