import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import type { DatosAlternativas } from '../../../logica/estrategia/alternativas';
import { colorPortafolio } from '../../../logica/estrategia/grafica-desempeno';
import {
  acordeAlPerfil,
  AYUDA_PORCENTAJES,
  cerradosMonitor,
  fechasPeriodo,
  fracciones,
  filasMonitor,
  idsMonitor,
  lineasMonitor,
  listaInicial,
  NOTA_MONITOR,
  PERIODOS_MONITOR,
  ponerYRepartir,
  repartirLibres,
  seriesMonitor,
  TITULO_GRAFICA_MONITOR,
  TITULO_MONITOR,
  textoReglaPerfil,
  type PeriodoMonitor,
} from '../../../logica/estrategia/monitor-estrategia';
import { sumaPesos, type Pesos } from '../../../logica/estrategia/propuesta';
import { esCerrado } from '../../../logica/estrategia/calibrador';
import {
  ordenPrincipales,
  sePuedeAgregar,
  tipoPerfil,
  tituloPerfil,
} from '../../../logica/portafolios/principales';
import { LeyendaPerfil } from '../../../piezas/perfil-portafolio/leyenda-perfil';
import { marcasVentaPorPortafolio } from '../../../logica/estrategia/posiciones';
import { Icono } from '../../../../components/icono/icono';
import {
  celdasComoLeFue,
  COLUMNAS_COMO_LE_FUE,
  totalComoLeFue,
} from '../../../logica/estrategia/como-le-fue';
import { variacionDe, type FilaDesempeno } from '../../../logica/estrategia/desempeno';
import { EstrategiaStore } from '../../../state/estrategia.store';
import { Minigrafica } from '../../portafolio/minigrafica/minigrafica';
import { DatosEstrategia } from '../../../state/datos-estrategia';
import { GraficaDesempeno } from '../../portafolio/grafica-desempeno/grafica-desempeno';

/** Un cambio de la estrategia nueva: los porcentajes y el nombre de cada portafolio */
export interface CambioMonitor {
  propuesta: Pesos;
  nombres: Record<string, string>;
}

/**
 * Monitor de la estrategia, como el comparador del Monitor del cliente pero mientras se arma la distribución: arranca
 * con los portafolios de hoy; se agregan portafolios para compararlos, se escribe su porcentaje (el resto se reparte
 * entre los demás) o se quitan. La gráfica en base 100 y la tabla comparan cada portafolio y la estrategia nueva con la
 * actual, por periodo o entre dos fechas. Simulación con datos pasados, no una recomendación.
 */
@Component({
  selector: 'nc-es-monitor-estrategia',
  imports: [GraficaDesempeno, Icono, LeyendaPerfil, Minigrafica],
  templateUrl: './monitor-estrategia.html',
  styleUrl: './monitor-estrategia.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEstrategia {
  readonly d = input.required<DatosAlternativas>();
  /** Distribución de hoy (pesos por portafolio) */
  readonly hoy = input.required<Pesos>();
  /** La lista que se edita (la propuesta del store) */
  readonly lista = input.required<Pesos>();
  /** Lo que se simula como estrategia nueva (en gestión parcial, la distribución resultante) */
  readonly nueva = input.required<Pesos>();
  readonly nombres = input.required<(id: string) => string>();
  readonly soloLectura = input(false);
  /**
   * La lista puede quedar vacía (gestión parcial): al quitar el portafolio no se vuelve a la distribución de hoy, se
   * invita a agregar el portafolio por el que se cambia
   */
  readonly permitirVacia = input(false);
  readonly cambiar = output<CambioMonitor>();
  /** El periodo que se ve (Desde / Hasta): el resumen de la estrategia usa el mismo */
  readonly cambiarFechas = output<{ desde: string; hasta: string }>();

  private readonly datos = inject(DatosEstrategia);
  private readonly store = inject(EstrategiaStore);

  protected readonly titulo = TITULO_MONITOR;
  protected readonly ayudaPct = AYUDA_PORCENTAJES;
  protected readonly tituloGrafica = TITULO_GRAFICA_MONITOR;
  protected readonly nota = NOTA_MONITOR;
  protected readonly periodos = PERIODOS_MONITOR;
  protected readonly columnas = COLUMNAS_COMO_LE_FUE;

  protected readonly periodo = signal<PeriodoMonitor | null>('12m');
  /** Rango libre (Desde / Hasta); manda sobre el periodo */
  protected readonly rango = signal<{ desde: string; hasta: string } | null>(null);
  protected readonly elegido = signal('');

  constructor() {
    effect(() => this.cambiarFechas.emit(this.fechas()));
  }

  protected readonly fechas = computed(
    () => this.rango() ?? fechasPeriodo(this.periodo() ?? '12m', this.datos.hoy),
  );
  protected readonly maxFecha = this.datos.hoy.slice(0, 10);

  /** La lista del editor: la propuesta, o la de hoy si todavía no hay */
  protected readonly editable = computed(() =>
    this.permitirVacia() && !Object.keys(this.lista()).length ? {} : listaInicial(this.hoy(), this.lista()),
  );
  /** La marca de venta de Contigo de lo que el cliente tiene en los contratos marcados (id en mayúsculas) */
  private readonly marcas = computed(() => marcasVentaPorPortafolio(this.d().diagnostico.pos.posiciones));
  /**
   * Los cerrados, con el título de su etiqueta: lo que Contigo marca sin venta y, sin la marca, los cerrados hasta su
   * vencimiento por el nombre (CAT, Inmobiliario CPA, Renta Fija 2030…). No se ajustan ni se quitan
   */
  private readonly cerrados = computed(() =>
    cerradosMonitor(Object.keys(this.editable()), this.nombres(), this.marcas()),
  );
  protected readonly fijos = computed(() => new Set(this.cerrados().keys()));
  protected readonly vacia = computed(() => !Object.keys(this.editable()).length);
  private readonly simNueva = computed(() => (Object.keys(this.nueva()).length ? this.nueva() : this.editable()));
  private readonly ids = computed(() =>
    idsMonitor(this.hoy(), { ...this.editable(), ...this.simNueva() }),
  );
  private readonly h = computed(() => {
    const lineas = lineasMonitor(this.hoy(), this.simNueva(), this.ids());
    if (!lineas.length) return null;
    const { desde, hasta } = this.fechas();
    const h = this.datos.historicosEntre(lineas, desde, hasta);
    // Un portafolio sin serie deja sin línea a todas: se simulan las demás y esas filas dicen «Sin datos»
    const sin = h.alineados?.sinSerie ?? [];
    if (!sin.length) return h;
    const conDatos = lineas.filter(
      (l) => !Object.keys(l.pesos).some((k) => sin.includes(k.toUpperCase())),
    );
    return conDatos.length ? this.datos.historicosEntre(conDatos, desde, hasta) : null;
  });
  protected readonly filas = computed(() =>
    filasMonitor(this.hoy(), this.simNueva(), this.ids(), this.h(), this.nombres()),
  );
  /** Por defecto solo las dos estrategias; con el interruptor, también cada portafolio */
  protected readonly verPortafolios = signal(false);
  protected readonly series = computed(() =>
    seriesMonitor(
      this.verPortafolios() ? this.filas() : this.filas().filter((f) => f.tipo !== 'portafolio'),
      this.h(),
    ),
  );
  /** La nueva todavía es igual a la actual (mismos portafolios y porcentajes) */
  protected readonly iguales = computed(() => {
    const a = fracciones(this.hoy());
    const b = fracciones(this.simNueva());
    const ids = new Set([...Object.keys(a), ...Object.keys(b)]);
    return ids.size > 0 && [...ids].every((id) => Math.abs((a[id] ?? 0) - (b[id] ?? 0)) < 0.005);
  });

  /** El contrato elegido en Situación: sus cifras de Contigo en el periodo del monitor */
  private readonly contratos = computed(
    () =>
      this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? [])
        .contratos ?? [],
  );
  private readonly cliente = computed(() => {
    const { desde, hasta } = this.fechas();
    return this.datos.desempeno(this.contratos(), `rango:${desde}:${hasta}`);
  });

  /**
   * La tabla, con las mismas cifras de «Desempeño de los portafolios» del paso 2: valor de la unidad, saldo, aportes,
   * retiros, ganancia y TIR. Un portafolio que entra no tiene cifras del cliente: solo su valor de unidad.
   */
  protected readonly tabla = computed(() => {
    const filas = this.cliente().filas;
    const total = totalComoLeFue(filas);
    const { desde, hasta } = this.fechas();
    return this.filas()
      .filter((m) => m.tipo === 'portafolio')
      .map((m) => {
        const delCliente = filas.find((f) => f.id.toUpperCase() === m.id);
        const f = delCliente ?? this.filaSinCliente(m.id, m.nombre, desde, hasta);
        const x = celdasComoLeFue(f, '12m', total);
        return {
          m,
          f,
          x: delCliente ? x : { ...x, saldo: '—', parte: '', aportes: '—', retiros: '—', ganancia: '—', tir: '—', negGanancia: false, negTir: false },
          etiqueta: `Valor de la unidad en el periodo: ${x.variacion}`,
        };
      });
  });

  /** Las fichas del editor, con el color de su línea */
  protected readonly chips = computed(() => {
    const ids = this.ids();
    const p = this.editable();
    return Object.keys(p).map((id) => ({
      id,
      nombre: this.nombres()(id),
      valor: p[id] ?? 0,
      cerrado: this.fijos().has(id),
      tituloCerrado: this.cerrados().get(id) ?? '',
      color: colorPortafolio(Math.max(0, ids.indexOf(id.toUpperCase()))),
    }));
  });
  protected readonly suma = computed(() => Math.round(sumaPesos(this.editable())));
  /** El perfil de inversionista del contrato elegido */
  private readonly perfilCliente = computed(() => {
    const [n] = this.contratos();
    const c = this.datos.perfil().contratos;
    return (c.estado === 'ok' ? c.datos.find((x) => x.numero === n)?.perfil : null) ?? null;
  });
  protected readonly reglaPerfil = computed(() => textoReglaPerfil(this.perfilCliente()));
  /**
   * Todos los portafolios Multifund y FIC que no estén ya en la lista (antes solo los acordes a su perfil, ver
   * acordeAlPerfil). Los que están por encima de su perfil se marcan: el asesor los puede proponer, con la advertencia.
   * Solo se ofrecen los FPV abiertos, especiales y CAT y los FIC con valor de unidad en los últimos 30 días; los
   * cerrados se ven pero no se pueden elegir. Van con los principales primero, por la clasificación, el perfil y el
   * nombre del catálogo (principales.ts). `punto`: el color del perfil en la lista; los cerrados no lo llevan porque su
   * texto no dice el perfil.
   */
  protected readonly candidatos = computed(() => {
    const ya = new Set(Object.keys(this.editable()).map((k) => k.toUpperCase()));
    const perfil = this.perfilCliente();
    const fondos = this.d().fondos.filter((f) => sePuedeAgregar(f, this.datos.hoy));
    return ordenPrincipales(
      fondos,
      fondos,
      (f) => f.id,
      (f) => f.id,
    )
      .map((f) => {
        // Se ven en la lista pero no se pueden elegir: cerrados hasta su vencimiento (por el nombre)
        const cerrado = esCerrado({ name: f.nombre });
        return {
          id: f.id.toUpperCase(),
          nombre: f.nombre,
          perfil: f.perfil,
          fic: /^FIC/i.test(f.clasificacion ?? ''),
          fuera: !!perfil && !acordeAlPerfil(f.perfil, perfil),
          cerrado,
          punto: cerrado ? null : tipoPerfil(f.perfil),
        };
      })
      .filter((f) => !ya.has(f.id));
  });
  protected readonly tituloPerfil = tituloPerfil;
  protected readonly gruposCandidatos = computed(() =>
    [
      { titulo: 'Multifund', items: this.candidatos().filter((c) => !c.fic) },
      { titulo: 'Fondos de inversión colectiva (FIC)', items: this.candidatos().filter((c) => c.fic) },
    ].filter((g) => g.items.length),
  );

  /** Un portafolio que el cliente no tiene: su valor de unidad en el periodo, sin cifras del cliente */
  private filaSinCliente(id: string, nombre: string, desde: string, hasta: string): FilaDesempeno {
    const s = this.datos.seriesFondos([id], desde, hasta);
    const serie = s.estado === 'ok' ? (s.datos[id] ?? []) : [];
    return {
      id,
      nombre,
      producto: null,
      contratos: [],
      saldo: 0,
      aportes: null,
      retiros: null,
      ganancia: null,
      tirPct: null,
      tirPendiente: false,
      serie,
      variacion: variacionDe(serie),
      valorUnidad: serie.at(-1)?.valor ?? null,
    };
  }

  /** Personalizado: muestra Desde / Hasta y arranca con las fechas que se estaban viendo */
  protected readonly personalizado = signal(false);

  protected elegirPeriodo(p: PeriodoMonitor): void {
    this.periodo.set(p);
    this.rango.set(null);
    this.personalizado.set(false);
  }

  protected elegirPersonalizado(): void {
    this.personalizado.set(true);
  }

  protected ponerFecha(cual: 'desde' | 'hasta', e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    if (!v) return;
    const f = { ...this.fechas(), [cual]: v };
    if (f.desde >= f.hasta) return;
    this.rango.set(f);
    this.periodo.set(null);
  }

  protected elegir(e: Event): void {
    this.elegido.set((e.target as HTMLSelectElement).value);
  }

  /** Entra en 0 %: aparece su línea para compararlo; su porcentaje se escribe en su ficha */
  protected agregar(): void {
    const id = this.elegido();
    const f = this.candidatos().find((c) => c.id === id);
    if (!f || f.cerrado) return;
    // En una lista vacía entra con el 100 %; si no, en 0 % para compararlo
    this.emitir({ ...this.editable(), [id]: this.vacia() ? 100 : 0 }, { [id]: f.nombre });
    this.elegido.set('');
  }

  protected poner(id: string, e: Event): void {
    const campo = e.target as HTMLInputElement;
    if (this.fijos().has(id)) return;
    const p = ponerYRepartir(this.editable(), id, Number(campo.value), this.fijos());
    campo.value = String(p[id] ?? 0);
    this.emitir(p);
  }

  protected quitar(id: string): void {
    if (this.fijos().has(id)) return;
    const p = { ...this.editable() };
    delete p[id];
    // Lo que tenía se reparte entre los demás, en proporción (los cerrados no cambian); en gestión parcial queda vacía
    this.emitir(Object.keys(p).length ? repartirLibres(p, this.fijos()) : {});
  }

  protected repartirIgual(): void {
    this.emitir(repartirLibres(this.editable(), this.fijos(), true));
  }

  private emitir(p: Pesos, extra: Record<string, string> = {}): void {
    const nombres = Object.fromEntries(Object.keys(p).map((id) => [id, extra[id] ?? this.nombres()(id)]));
    this.cambiar.emit({ propuesta: p, nombres });
  }
}
