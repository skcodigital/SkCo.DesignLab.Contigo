import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Icono } from '../../../components/icono/icono';
import { RENT_PER } from '../../../data/contratos.mock';
import { HOY } from '../../../data/conversaciones.mock';
import { CATALOGO, portafolioPorNombre } from '../../../estrategia/data/catalogo.mock';
import { ordenPrincipales, tipoPerfil } from '../../../estrategia/logica/portafolios/principales';
import { LeyendaPerfil } from '../../../estrategia/piezas/perfil-portafolio/leyenda-perfil';
import { PuntoPerfil } from '../../../estrategia/piezas/perfil-portafolio/punto-perfil';
import { Contrato } from '../../../interfaces/contrato';
import { ConversacionesStore } from '../../../state/conversaciones.store';
import { iso, pct, pesos } from '../../../utils/formato';
import { etiquetaCerrado } from '../../../utils/portafolios-cerrados';

/**
 * Pestaña Portafolios: saldo por portafolio, participación y rentabilidad por período. Los principales primero y con el
 * punto de su perfil, por la clasificación y el perfil del catálogo de portafolios (se reconocen por el nombre de
 * Contigo). Un portafolio cerrado lleva su etiqueta («Cerrado · Vence el …»); de los demás, con un monto, sale el retiro.
 */
@Component({
  selector: 'nc-tab-portafolios',
  imports: [Icono, LeyendaPerfil, PuntoPerfil],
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
  /** Cada portafolio con el tipo de su perfil y la etiqueta de cerrado (la marca de venta de Contigo o, sin ella, el nombre) */
  protected readonly filas = computed(() => {
    const hoy = iso(HOY);
    return ordenPrincipales(
      this.contrato().port,
      CATALOGO,
      (x) => x.nombre,
      (p) => p.nombre,
    ).map((x) => ({
      ...x,
      tipo: tipoPerfil(portafolioPorNombre(x.nombre)?.perfil),
      cerrado: etiquetaCerrado(x, hoy),
    }));
  });
  private readonly ajuste = computed(() => RENT_PER.find((r) => r[0] === this.st().rentPer)?.[2] ?? 0);

  protected rentabilidad(r: number | null): string {
    return r == null ? '—' : pct(r + this.ajuste(), 2);
  }
}
