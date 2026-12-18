import { inject, Injectable } from '@angular/core';
import {
  alternativasFicticias,
  CLIENTE_ESTRATEGIA,
  comparablesFicticios,
  compararFicticio,
  contratosFicticios,
  fichasFicticias,
  fondosFicticios,
  HOY_ESTRATEGIA,
  metricasFicticias,
  perfilFicticio,
  puntosFicticios,
} from '../data';
import { CasoId, comparablesDeCaso, contratosDeCaso, perfilDeCaso } from '../data/casos';
import {
  CatalogoComparables,
  ContratoContigo,
  FichaGuardada,
  PeriodoId,
  PuntosContigo,
  SerieComparable,
} from '../interfaces/contigo';
import {
  ActivoMetricas,
  AlternativasEstrategia,
  MetricasEstrategia,
  PerfilEstrategia,
  PeriodoMetricas,
} from '../interfaces/estrategia';
import { Seccion } from '../interfaces/seccion';
import {
  alternativasDe,
  DatosAlternativas,
  idsAlternativas,
} from '../logica/estrategia/alternativas';
import {
  contratosConsolidado,
  DesempenoPortafolios,
  desempenoDe,
  fichasDe,
  FichasDe,
  idsPedidos,
  PERIODO_DIAGNOSTICO,
  PosicionesCliente,
  posicionesClienteDe,
  PuntosPorContrato,
  seriesFondosDe,
} from '../logica/estrategia/datos';
import { Diagnostico, diagnosticoDe, idsDiagnostico } from '../logica/estrategia/diagnostico';
import { LineaPesos, Punto, VentanaHistorico } from '../logica/estrategia/historico';
import {
  DatosHistoricos,
  fechasHistoricos,
  historicosDe,
  historicosEntre,
  idsHistoricos,
} from '../logica/estrategia/historicos';
import { SeleccionContratos, seleccionContratosDe } from '../logica/estrategia/seleccion';
import { CasosEstrategia } from './casos-estrategia';
import { voluntariosDe } from '../logica/estrategia/contratos';
import { indiceDiversificacion, menosDiversificado } from '../logica/estrategia/diversificacion';
import { TirContrato, tirDeContrato } from '../logica/estrategia/tir-contrato';

/**
 * Los datos del journey «Revisión de estrategia de inversión» en el DesignLab: lo que en el laboratorio de Lovable
 * hacen los hooks (usePosiciones, useDiagnostico, useDesempeno, useAlternativas, useHistoricos…) con las consultas a
 * Contigo, aquí con los datos ficticios de Óscar (`data/`) y la misma lógica pura (`logica/`). Sin HTTP: todo es
 * síncrono y determinista, y se memoriza por caso y argumentos para que los `computed` de las partes sean estables. El
 * caso del panel «Prototipo» (`data/casos.ts`) cambia lo que entrega Contigo (contratos, perfil, mercados); lo que
 * todavía está en camino con las demoras lo dice cada parte con `CasosEstrategia.consultando`.
 */
@Injectable({ providedIn: 'root' })
export class DatosEstrategia {
  /** «Hoy» del DesignLab (yyyy-mm-dd) */
  readonly hoy = HOY_ESTRATEGIA;
  /** El cliente (documento ficticio) */
  readonly cliente = CLIENTE_ESTRATEGIA;

  private readonly casos = inject(CasosEstrategia);
  private readonly memo = new Map<string, unknown>();

  /** La lista de contratos de Contigo (contratosNavegador) */
  contratos(): Seccion<ContratoContigo[]> {
    return this.una('contratos', (caso) => contratosDeCaso(caso, contratosFicticios()));
  }

  /** Los puntos de unos contratos en un periodo (puntosNavegador) */
  puntos(periodo: PeriodoId, contratos: readonly string[]): PuntosContigo {
    const lista = [...contratos].sort();
    return this.una(`puntos:${periodo}:${lista.join(',')}`, () => puntosFicticios(periodo, lista));
  }

  /** Las posiciones de todos los contratos del cliente en los últimos 12 meses (usePosiciones) */
  posiciones(): PosicionesCliente {
    return this.una('posiciones', () => {
      const contratos = this.contratos();
      return posicionesClienteDe(
        contratos,
        this.puntosPorContrato(PERIODO_DIAGNOSTICO, this.numeros(contratos)),
      );
    });
  }

  /**
   * Los contratos sobre los que va la conversación (useSeleccionContratos): los marcados en Cliente o, sin marcar, los
   * de la misión (vacío: todos los voluntarios).
   */
  seleccion(
    marcados: readonly string[] | undefined,
    contratosMision: readonly string[],
  ): SeleccionContratos {
    return seleccionContratosDe(this.contratos(), marcados, contratosMision, this.menosDiversificado());
  }

  /** Todos los contratos que se pueden elegir (pensión voluntaria y FIC): lo que muestra Situación */
  voluntarios(): string[] {
    const c = this.contratos();
    return this.una('voluntarios', () => (c.estado === 'ok' ? voluntariosDe(c.datos) : []));
  }

  /** La diversificación de cada contrato que se puede elegir */
  diversificacion(): { numero: string; indice: number | null }[] {
    return this.una('diversificacion', () =>
      this.voluntarios().map((numero) => ({
        numero,
        indice: indiceDiversificacion(this.diagnostico([numero]).clase),
      })),
    );
  }

  /**
   * La TIR de los últimos 12 meses de cada contrato que se puede elegir, con la regla de Monitor (tirDeContrato): la de
   * Contigo con un portafolio, la calculada con los flujos del contrato con varios. Nunca un promedio de sus TIR.
   */
  desempenoContratos(periodo: PeriodoId = '12m'): ({ numero: string } & TirContrato)[] {
    return this.una(`desempeno-contratos:${periodo}`, () =>
      this.voluntarios().map((numero) => {
        const p = this.puntos(periodo, [numero]).portafolios;
        return { numero, ...tirDeContrato(p.estado === 'ok' ? p.datos : []) };
      }),
    );
  }

  /** El contrato menos diversificado: el que se propone al abrir si la misión no trae uno */
  private menosDiversificado(): string | null {
    return menosDiversificado(this.diversificacion());
  }

  /** Las fichas guardadas de unos portafolios, leídas (useFichasDe) */
  fichas(ids: readonly string[]): FichasDe {
    const pedidos = idsPedidos(ids);
    return this.una(`fichas:${pedidos.join(',')}`, () =>
      pedidos.length ? fichasDe(fichasFicticias(pedidos), pedidos) : fichasDe(null),
    );
  }

  /** La ficha guardada de un portafolio con la fecha en que se leyó (En qué invierte del detalle); null: no hay */
  fichaGuardada(id: string): FichaGuardada | null {
    return this.una(`ficha:${id.toUpperCase()}`, () => {
      const s = fichasFicticias([id.toUpperCase()]);
      return s.estado === 'ok' ? (s.datos.fichas[0] ?? null) : null;
    });
  }

  /** El diagnóstico de los contratos marcados (useDiagnostico); null: todos */
  diagnostico(contratos: readonly string[] | null): Diagnostico {
    return this.una(`diagnostico:${this.clave(contratos)}`, () => {
      const todas = this.posiciones();
      return diagnosticoDe(todas, this.fichas(idsDiagnostico(todas)), contratos);
    });
  }

  /** «Cómo le fue» de los contratos marcados en un periodo (useDesempeno), con la TIR consolidada si hace falta */
  desempeno(
    contratos: readonly string[] | null,
    periodo: Exclude<PeriodoId, 'ultimo'>,
  ): DesempenoPortafolios {
    return this.una(`desempeno:${periodo}:${this.clave(contratos)}`, () => {
      const puntos = this.puntosPorContrato(periodo, contratos ?? []);
      const juntos = contratosConsolidado(contratos, puntos);
      return desempenoDe(contratos, puntos, juntos ? this.puntos(periodo, juntos) : null);
    });
  }

  /** El perfil de cada contrato y las Recomendaciones Profesionales del cliente (usePerfilEstrategia) */
  perfil(): PerfilEstrategia {
    return this.una('perfil', (caso) => perfilDeCaso(caso, perfilFicticio(), this.contratos()));
  }

  /** El catálogo de portafolios Skandia y las mezclas Invested (useAlternativasEstrategia) */
  catalogo(): AlternativasEstrategia {
    return this.una('catalogo', () => alternativasFicticias());
  }

  /** Las alternativas de los contratos marcados (useAlternativas) */
  alternativas(contratos: readonly string[] | null): DatosAlternativas {
    return this.una(`alternativas:${this.clave(contratos)}`, () => {
      const datos = this.catalogo();
      return alternativasDe({
        diagnostico: this.diagnostico(contratos),
        datos,
        perfil: this.perfil(),
        fichas: this.fichas(idsAlternativas(datos)),
        contratos,
      });
    });
  }

  /** Rentabilidad y volatilidad de portafolios y mezclas en un periodo (useMetricasEstrategia) */
  metricas(periodo: PeriodoMetricas, activos: readonly ActivoMetricas[]): MetricasEstrategia {
    const claves = activos.map((a) => `${a.tipoActivo}:${a.idReferencia}`).sort();
    return this.una(`metricas:${periodo}:${claves.join(',')}`, () =>
      metricasFicticias(periodo, [...activos]),
    );
  }

  /** El valor de unidad histórico de unos portafolios (useSeriesFondos): datos de cada fondo, no del cliente */
  seriesFondos(
    ids: readonly string[],
    desde: string,
    hasta: string,
  ): Seccion<Record<string, Punto[]>> {
    const pedidos = idsPedidos(ids);
    return this.una(`fondos:${desde}:${hasta}:${pedidos.join(',')}`, () =>
      seriesFondosDe(fondosFicticios(pedidos, desde, hasta), pedidos),
    );
  }

  /** Las líneas simuladas con datos pasados de una ventana (useHistoricos) */
  historicos(lineas: readonly LineaPesos[], ventana: VentanaHistorico): DatosHistoricos {
    const { desde, hasta } = fechasHistoricos(ventana, this.hoy);
    const ids = idsHistoricos(lineas);
    return historicosDe(
      lineas,
      ventana,
      ids.length ? this.seriesFondos(ids, desde, hasta) : null,
      this.hoy,
    );
  }

  /** Las líneas simuladas entre dos fechas (el monitor de la estrategia, con periodos y rango libre) */
  historicosEntre(lineas: readonly LineaPesos[], desde: string, hasta: string): DatosHistoricos {
    const ids = idsHistoricos(lineas);
    return historicosEntre(lineas, desde, hasta, ids.length ? this.seriesFondos(ids, desde, hasta) : null);
  }

  /** Los indicadores, mercados, CDTs y mezclas con que se compara (useMercado) */
  comparables(): CatalogoComparables {
    return this.una('comparables', (caso) => comparablesDeCaso(caso, comparablesFicticios()));
  }

  /** La serie de un indicador de mercado (useSeriesMercado) */
  serieMercado(id: string, desde: string, hasta: string): Seccion<SerieComparable> {
    return this.una(`comparar:${id}:${desde}:${hasta}`, () => compararFicticio(id, desde, hasta));
  }

  private puntosPorContrato(periodo: PeriodoId, contratos: readonly string[]): PuntosPorContrato {
    return Object.fromEntries(contratos.map((n) => [n, this.puntos(periodo, [n])]));
  }

  private numeros(s: Seccion<ContratoContigo[]>): string[] {
    return s.estado === 'ok' ? s.datos.map((c) => c.numero) : [];
  }

  private clave(contratos: readonly string[] | null): string {
    return contratos ? [...contratos].sort().join(',') : '*';
  }

  /** Memoriza por caso: leer el caso aquí hace que los `computed` que piden datos se recalculen al cambiarlo */
  private una<T>(clave: string, f: (caso: CasoId) => T): T {
    const caso = this.casos.caso();
    const k = `${caso}|${clave}`;
    if (!this.memo.has(k)) this.memo.set(k, f(caso));
    return this.memo.get(k) as T;
  }
}
