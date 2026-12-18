import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import type { PerfilRiesgo } from '../../../../logica/portafolios/volatilidad';
import { BANDAS_PERFIL } from '../../../../logica/portafolios/volatilidad';
import {
  ARIA_CALIBRADOR,
  ARIA_CERRAR_CALIBRADOR,
  ARIA_LIMITE,
  ARIA_MAXIMA,
  alternarFijo,
  BOTON_CALIBRAR,
  calibrarDeshabilitado,
  cerradosDe,
  DESHACER,
  ejecutarCalibrador,
  explicacionCalibrador,
  fechasCalibrador,
  HechoCalibrador,
  idsSeriesCalibrador,
  LEYENDA_LIMITE,
  LEYENDA_NO_MOVER,
  leerMaxima,
  limiteDe,
  type MarcaVenta,
  MAXIMA_INVALIDA,
  miPerfil,
  NOTA_REGLAS,
  OpcionLimite,
  opcionInicial,
  OTRA_MAXIMA,
  textoCerrado,
  textoErrorCalibrador,
  textoMaximaInicial,
  textoNoMover,
  textoOpcionLimite,
  textoResultado,
  textoSinPerfil,
  TITULO_CALIBRADOR,
  vigente,
} from '../../../../logica/estrategia/calibrador-ui';
import type { VentanaHistorico } from '../../../../logica/estrategia/historico';
import type { Pesos } from '../../../../logica/estrategia/propuesta';
import { DatosEstrategia } from '../../../../state/datos-estrategia';

/**
 * «Calibrar» en la distribución de Autogestión (Calibrador de Wealth Navigator): el asesor fija un límite de volatilidad
 * (la banda de un perfil o una máxima) y los porcentajes de la lista se acomodan moviendo lo menos posible. Es una
 * herramienta de configuración, no una recomendación: no elige portafolios ni mira rentabilidades, y lo calibrado se
 * puede deshacer. Usa las mismas series y la misma ventana que la simulación de abajo.
 */
@Component({
  selector: 'nc-es-calibrador',
  templateUrl: './calibrador.html',
  styleUrl: './calibrador.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Calibrador {
  private readonly datos = inject(DatosEstrategia);

  /** Lo de hoy (la simulación de abajo arranca cuando las dos líneas tienen dato) */
  readonly hoy = input.required<Pesos>();
  /** La distribución de la lista (suma 100) */
  readonly propuesta = input.required<Pesos>();
  /** Los pesos que se simulan con esa distribución (en gestión parcial, lo que queda en el contrato) */
  readonly evaluar = input.required<(p: Pesos) => Pesos>();
  readonly ventana = input.required<VentanaHistorico>();
  /** Los perfiles del cliente que usa el journey (su Recomendación Profesional o sus contratos) */
  readonly perfiles = input.required<readonly PerfilRiesgo[]>();
  readonly nombres = input.required<(id: string) => string>();
  /** La marca de venta de Contigo de cada portafolio en los contratos marcados (null: sin marca; ver esCerrado) */
  readonly marcaVenta = input<MarcaVenta>(() => null);
  readonly aplicar = output<Pesos>();
  readonly cerrar = output<void>();

  protected readonly textos = {
    titulo: TITULO_CALIBRADOR,
    aria: ARIA_CALIBRADOR,
    cerrar: ARIA_CERRAR_CALIBRADOR,
    limite: LEYENDA_LIMITE,
    ariaLimite: ARIA_LIMITE,
    otra: OTRA_MAXIMA,
    ariaMaxima: ARIA_MAXIMA,
    maximaInvalida: MAXIMA_INVALIDA,
    noMover: LEYENDA_NO_MOVER,
    calibrar: BOTON_CALIBRAR,
    deshacer: DESHACER,
    reglas: NOTA_REGLAS,
  };

  protected readonly opcion = linkedSignal<OpcionLimite>(() => opcionInicial(this.perfiles()));
  protected readonly maxima = signal(textoMaximaInicial());
  protected readonly fijosAsesor = signal<ReadonlySet<string>>(new Set());
  private readonly hecho = signal<HechoCalibrador | null>(null);

  protected readonly explicacion = computed(() => explicacionCalibrador(this.ventana()));
  protected readonly bandas = computed(() => {
    const mio = miPerfil(this.perfiles());
    return BANDAS_PERFIL.map((b) => ({
      perfil: b.perfil,
      texto: textoOpcionLimite(b.perfil, mio),
    }));
  });
  protected readonly sinPerfil = computed(() => textoSinPerfil(this.perfiles()));
  protected readonly maximaValida = computed(() => leerMaxima(this.maxima()).valida);
  private readonly limite = computed(() => limiteDe(this.opcion(), this.maxima()));

  private readonly cerrados = computed(() =>
    cerradosDe(Object.keys(this.propuesta()), this.nombres(), this.marcaVenta()),
  );
  protected readonly lista = computed(() => {
    const p = this.propuesta();
    const cerrados = this.cerrados();
    const fijos = this.fijosAsesor();
    const nombres = this.nombres();
    const marcaVenta = this.marcaVenta();
    return Object.keys(p).map((id) => ({
      id,
      texto: textoNoMover(nombres(id), p[id] ?? 0),
      cerrado: cerrados.has(id),
      // Contigo no permite venderlo hoy, o cerrado hasta su vencimiento
      motivo: cerrados.has(id) ? textoCerrado(nombres(id), marcaVenta(id)) : null,
      fijo: cerrados.has(id) || fijos.has(id),
    }));
  });

  /** Los mismos portafolios y fechas que pide la simulación de abajo */
  private readonly series = computed(() => {
    const { desde, hasta } = fechasCalibrador(this.ventana(), this.datos.hoy);
    const ids = idsSeriesCalibrador(this.hoy(), this.propuesta(), this.evaluar());
    return this.datos.seriesFondos(ids, desde, hasta);
  });
  protected readonly deshabilitado = computed(() =>
    calibrarDeshabilitado(this.limite(), this.series()),
  );
  protected readonly error = computed(() => {
    const s = this.series();
    return s.estado === 'error' ? textoErrorCalibrador(s.mensaje) : null;
  });

  /** Lo calibrado, mientras la lista siga como quedó */
  protected readonly resultado = computed(() => {
    const h = vigente(this.hecho(), this.propuesta());
    return h ? { ...textoResultado(h.resultado, this.nombres()), previo: h.previo } : null;
  });

  protected elegir(o: OpcionLimite): void {
    this.opcion.set(o);
  }

  protected escribirMaxima(e: Event): void {
    this.maxima.set((e.target as HTMLInputElement).value);
  }

  protected fijar(id: string, e: Event): void {
    this.fijosAsesor.set(
      alternarFijo(this.fijosAsesor(), id, (e.target as HTMLInputElement).checked),
    );
  }

  protected ejecutar(): void {
    const r = ejecutarCalibrador({
      limite: this.limite(),
      series: this.series(),
      hoy: this.hoy(),
      propuesta: this.propuesta(),
      evaluar: this.evaluar(),
      cerrados: this.cerrados(),
      fijosAsesor: this.fijosAsesor(),
    });
    if (!r) return;
    if (r.aplicar) this.aplicar.emit(r.aplicar);
    this.hecho.set(r.hecho);
  }

  protected deshacer(previo: Pesos): void {
    this.aplicar.emit(previo);
    this.hecho.set(null);
  }
}
