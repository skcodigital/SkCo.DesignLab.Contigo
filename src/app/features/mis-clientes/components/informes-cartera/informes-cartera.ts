import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { AvisoStore } from '@core/state/aviso.store';
import { IdOportunidad } from '@features/mis-clientes/data/mis-clientes.mock';
import { Formato, Informe, INFORMES } from '@features/mis-clientes/data/informes.mock';
import { ACTUALIZACION } from '@features/mis-clientes/data/resumen.mock';

/** «Mis clientes» · pestaña Informes: informes descargables de la cartera del asesor. */
@Component({
  selector: 'nc-informes-cartera',
  templateUrl: './informes-cartera.html',
  styleUrl: './informes-cartera.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InformesCartera {
  /** Ver en «Detalle de clientes» los mismos clientes del informe. */
  readonly verTabla = output<IdOportunidad | null>();

  private readonly aviso = inject(AvisoStore);
  protected readonly informes = INFORMES;
  protected readonly actualizacion = ACTUALIZACION;

  protected descargar(inf: Informe, formato: Formato): void {
    this.aviso.mostrar(`Descargar «${inf.titulo}» en ${formato}: esta acción aún no está en el laboratorio.`);
  }
}
