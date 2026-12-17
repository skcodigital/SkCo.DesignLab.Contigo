import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Icono } from '../../../components/icono/icono';
import { RENT_PER } from '../../../data/contratos.mock';
import { HOY } from '../../../data/conversaciones.mock';
import { Contrato } from '../../../interfaces/contrato';
import { ConversacionesStore } from '../../../state/conversaciones.store';
import { iso, pct, pesos } from '../../../utils/formato';
import { etiquetaCerrado } from '../../../utils/portafolios-cerrados';

/**
 * Pestaña Portafolios: saldo por portafolio, participación y rentabilidad por período. Un portafolio cerrado lleva su
 * etiqueta («Cerrado · Vence el …»); de los demás, con un monto, sale el retiro.
 */
@Component({
  selector: 'nc-tab-portafolios',
  imports: [Icono],
  templateUrl: './tab-portafolios.html',
  styleUrl: './tab-portafolios.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabPortafolios {
  protected readonly store = inject(ConversacionesStore);
  readonly contrato = input.required<Contrato>();

  protected readonly pesos = pesos;
  protected readonly periodos = RENT_PER;
  protected readonly st = this.store.st;
  protected readonly total = computed(() => this.contrato().port.reduce((a, x) => a + x.saldo, 0));
  /** Cada portafolio con la etiqueta de cerrado (la marca de venta de Contigo o, sin ella, el nombre), si lo está */
  protected readonly filas = computed(() => {
    const hoy = iso(HOY);
    return this.contrato().port.map((x) => ({ ...x, cerrado: etiquetaCerrado(x, hoy) }));
  });
  private readonly ajuste = computed(() => RENT_PER.find((r) => r[0] === this.st().rentPer)?.[2] ?? 0);

  protected rentabilidad(r: number | null): string {
    return r == null ? '—' : pct(r + this.ajuste(), 2);
  }
}
