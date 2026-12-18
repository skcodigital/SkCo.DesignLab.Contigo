import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DatosReporteFuerzaVentas, reporteFuerzaVentasHtml, reporteFuerzaVentasNuevoHtml } from '@features/ficha-cliente/utils/reporte-fuerza-ventas';
import { NgTemplateOutlet } from '@angular/common';
import { ReporteVisorModal } from '../reporte-visor-modal/reporte-visor-modal';
import { DetallesMf } from '@features/ficha-cliente/interfaces/productos';

/**
 * Pestaña Detalles de Multifund «Skandia Capital + Seguros», copiada de Contigo: «Más detalles del contrato» y
 * «Coberturas del seguro» en un solo recuadro gris (con dos botones «Reporte de fuerza de ventas»: el diseño actual y el nuevo, que abren el reporte en un visor tipo PDF), con los campos en dos columnas y, debajo, los
 * beneficiarios de la póliza de vida en tarjetas (solo Skandia Capital + Seguros). Un campo sin valor muestra
 * «No disponible» con el ícono de información. Todos los campos son de solo lectura.
 */
@Component({
  selector: 'nc-producto-detalles-mf',
  imports: [NgTemplateOutlet, ReporteVisorModal],
  templateUrl: './producto-detalles-mf.html',
  styleUrl: './producto-detalles-mf.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductoDetallesMf {
  readonly detalles = input.required<DetallesMf>();
  /** Datos del «Reporte de fuerza de ventas»; sin ellos no se muestra el botón. */
  readonly reporte = input<Omit<DatosReporteFuerzaVentas, 'logo'>>();

  protected readonly visor = signal(false);
  /** Diseño del reporte que se abre: el actual de Contigo o el nuevo de los documentos de Skandia. */
  protected readonly diseno = signal<'actual' | 'nuevo'>('actual');

  /** Documento del reporte, con el logo servido por el laboratorio. */
  protected readonly reporteHtml = computed(() => {
    const datos = this.reporte();
    if (!datos) return '';
    const completos = { ...datos, logo: new URL('assets/logo-skandia.svg', document.baseURI).href };
    return this.diseno() === 'nuevo' ? reporteFuerzaVentasNuevoHtml(completos) : reporteFuerzaVentasHtml(completos);
  });

  /** Nombre del archivo en la barra del visor: contrato y año-mes de generación (…_AAAAMM.pdf), como en Contigo. */
  protected readonly nombreReporte = computed(() => {
    const datos = this.reporte();
    const contrato = datos?.contrato.find((c) => c.etiqueta === 'Contrato')?.valor;
    const [, mes, anio] = datos?.fechaGeneracion.split('/') ?? [];
    const periodo = mes && anio ? `_${anio}${mes}` : '';
    return `reporte-fuerza-de-ventas${contrato ? `-${contrato}` : ''}${periodo}.pdf`;
  });

  protected abrirReporte(diseno: 'actual' | 'nuevo'): void {
    this.diseno.set(diseno);
    this.visor.set(true);
  }
}
