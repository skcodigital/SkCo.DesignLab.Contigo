import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { UiStore } from '@core/state/ui.store';
import { injectMediaQuery } from '@core/utils/media-query';
import { ProductoComposicion } from '@features/ficha-cliente/components/producto/producto-composicion/producto-composicion';
import { ProductoMovil } from '@features/ficha-cliente/components/producto/producto-movil/producto-movil';
import { ProductoMovimientos } from '@features/ficha-cliente/components/producto/producto-movimientos/producto-movimientos';
import { ProductoRetencionesCpa } from '@features/ficha-cliente/components/producto/producto-retenciones-cpa/producto-retenciones-cpa';
import { ProductoCuentasCpa } from '@features/ficha-cliente/components/producto/producto-cuentas-cpa/producto-cuentas-cpa';
import { ProductoDetallesCpa } from '@features/ficha-cliente/components/producto/producto-detalles-cpa/producto-detalles-cpa';
import { ProductoDetallesMf } from '@features/ficha-cliente/components/producto/producto-detalles-mf/producto-detalles-mf';
import { ProductoIngresos } from '@features/ficha-cliente/components/producto/producto-ingresos/producto-ingresos';
import { ProductoInmuebles } from '@features/ficha-cliente/components/producto/producto-inmuebles/producto-inmuebles';
import { ProductoMovimientosMf } from '@features/ficha-cliente/components/producto/producto-movimientos-mf/producto-movimientos-mf';
import { ProductoMovimientosCpa } from '@features/ficha-cliente/components/producto/producto-movimientos-cpa/producto-movimientos-cpa';
import { ProductoTabs } from '@features/ficha-cliente/components/producto/producto-tabs/producto-tabs';
import { ProductoTarjetas } from '@features/ficha-cliente/components/producto/producto-tarjetas/producto-tarjetas';
import { MQ_FICHA_MOVIL } from '@features/ficha-cliente/constants/pestanas';
import { DURACION_GUIA_MS } from '@features/ficha-cliente/constants/pipeline';
import { TEXTOS_FICHA } from '@features/ficha-cliente/constants/textos';
import { CUENTAS_CPA, RETENCIONES_CPA, DETALLES_CPA, DETALLES_MF, INGRESOS_CPA, INMUEBLES_CPA, MOVIMIENTOS_CPA, MOVIMIENTOS_FIC } from '@features/ficha-cliente/data/productos.mock';
import { MOVIMIENTOS_MF } from '@features/ficha-cliente/data/movimientos-mf.mock';
import { REPORTE_FV_MF } from '@features/ficha-cliente/data/reporte-fv.mock';
import { PestanaProductoId } from '@features/ficha-cliente/interfaces/pestanas';
import { FuncionPipelineId } from '@features/ficha-cliente/interfaces/pipeline';
import { TipoProducto } from '@features/ficha-cliente/interfaces/productos';
import { ApagadoPipelineStore } from '@features/ficha-cliente/state/apagado-pipeline.store';
import { FichaStore } from '@features/ficha-cliente/state/ficha.store';
import { NovedadesStore } from '@features/ficha-cliente/state/novedades.store';
import { ProductoStore } from '@features/ficha-cliente/state/producto.store';
import { mostrarGuia } from '@features/ficha-cliente/utils/guia';
import { normalizarTipoProducto } from '@features/ficha-cliente/utils/pestanas';
import { buscarFuncion } from '@features/ficha-cliente/utils/pipeline';

/** Espera antes de llevar el foco a "Saldos a otras fechas" desde el aviso (deja pintar la sección). */
const ESPERA_FOCO_MS = 150;

/**
 * Ficha del producto (`/ficha/producto` Multifund, `?tipo=fic` FIC, `?tipo=cpa` FIC Inmobiliario Cerrado). Las migas y la
 * identidad del cliente vienen del layout; saldos, pestañas y retiros no se muestran (modo `vista-producto`).
 * Cuando el asesor elige una función en la modal del apagado de Pipeline, la abre y la resalta un momento.
 */
@Component({
  selector: 'nc-producto-page',
  imports: [ProductoMovil, ProductoTarjetas, ProductoTabs, ProductoComposicion, ProductoMovimientos, ProductoMovimientosCpa, ProductoMovimientosMf, ProductoInmuebles, ProductoIngresos, ProductoDetallesCpa, ProductoDetallesMf, ProductoCuentasCpa, ProductoRetencionesCpa],
  providers: [ProductoStore],
  templateUrl: './producto-page.html',
  styleUrl: './producto-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductoPage {
  /** Query param `?tipo=fic` (por defecto, Multifund). */
  readonly tipo = input<string>();

  protected readonly ficha = inject(FichaStore);
  protected readonly store = inject(ProductoStore);
  protected readonly novedades = inject(NovedadesStore);
  protected readonly pipeline = inject(ApagadoPipelineStore);
  private readonly ui = inject(UiStore);
  private readonly ventana = inject(DOCUMENT).defaultView;
  private readonly movil = injectMediaQuery(MQ_FICHA_MOVIL);
  private readonly composicion = viewChild(ProductoComposicion);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private timer?: ReturnType<typeof setTimeout>;
  private timerGuia?: ReturnType<typeof setTimeout>;
  private tipoCargado: TipoProducto | null = null;

  /** Función que se resalta al llegar desde la modal de Pipeline (unos segundos). */
  protected readonly guia = signal<FuncionPipelineId | null>(null);

  protected readonly movimientos = MOVIMIENTOS_FIC;
  protected readonly movimientosCpa = MOVIMIENTOS_CPA;
  protected readonly movimientosMf = MOVIMIENTOS_MF;
  protected readonly inmuebles = INMUEBLES_CPA;
  protected readonly ingresos = INGRESOS_CPA;
  protected readonly detallesCpa = DETALLES_CPA;
  protected readonly detallesMf = DETALLES_MF;
  protected readonly reporteFv = REPORTE_FV_MF;
  protected readonly cuentasCpa = CUENTAS_CPA;
  protected readonly retencionesCpa = RETENCIONES_CPA;
  protected readonly etiqueta = computed(() => TEXTOS_FICHA.producto.fichaDe(this.ficha.producto().nombre));

  constructor() {
    this.ui.set('vista-producto', true);

    // El query param decide el producto; abrirlo siempre empieza en Composición y saldos, corte a hoy.
    // Si el asesor eligió una función de Pipeline para este contrato, además la abre. (Si es para otro contrato,
    // espera a que el router cambie `tipo`.)
    effect(() => {
      const tipo = normalizarTipoProducto(this.tipo());
      const destino = this.pipeline.destino();
      untracked(() => {
        if (tipo !== this.tipoCargado) {
          this.tipoCargado = tipo;
          this.ficha.abrirProducto(tipo);
          this.store.cargarProducto(tipo);
        }
        if (destino?.tipo === tipo) {
          this.pipeline.recibir();
          this.llegarDesdePipeline(destino.funcion);
        }
      });
    });

    // En escritorio, la sección que se abrió desde la modal queda a la vista.
    afterRenderEffect(() => {
      const guia = this.guia();
      if (guia === 'movimientos' || guia === 'rentabilidades') mostrarGuia(this.panel()?.nativeElement);
    });

    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      clearTimeout(this.timerGuia);
      this.ui.set('vista-producto', false);
      this.ui.set('m-pf-sec', false);
    });
  }

  /** En móvil cada sección del producto abre como pantalla aparte. */
  protected abrirSeccion(id: PestanaProductoId): void {
    this.ficha.abrirSeccionProducto(id);
    if (this.movil()) {
      if (id === 'composicion') this.novedades.apagarSaldosOtrasFechas();
      this.ui.set('m-pf-sec', true);
      this.ventana?.scrollTo(0, 0);
    }
  }

  /**
   * Abre la función que el asesor eligió en la modal de Pipeline y la resalta. El resaltado (que la trae a la vista)
   * espera a que el router termine de subir la página al cambiar de contrato.
   */
  private llegarDesdePipeline(id: FuncionPipelineId): void {
    const funcion = buscarFuncion(id);
    if (id === 'saldos-fechas') this.irANovedad();
    else if (funcion.seccion) this.abrirSeccion(funcion.seccion);
    else this.ui.set('m-pf-sec', false);

    this.guia.set(null);
    clearTimeout(this.timerGuia);
    this.timerGuia = setTimeout(() => {
      this.guia.set(id);
      this.timerGuia = setTimeout(() => this.guia.set(null), DURACION_GUIA_MS);
    }, ESPERA_FOCO_MS);
  }

  /** Globo de novedad: abre Composición y saldos y lleva el foco al selector de fecha. */
  protected irANovedad(): void {
    this.abrirSeccion('composicion');
    this.novedades.apagarSaldosOtrasFechas();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.composicion()?.enfocarFecha(!this.movil()), ESPERA_FOCO_MS);
  }
}
