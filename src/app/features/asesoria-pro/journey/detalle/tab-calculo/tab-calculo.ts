import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Icono } from '../../../components/icono/icono';
import { TEXTOS_SIMULACION } from '../../../constants/textos';
import { MONTO_REFERENCIA } from '../../../data/contratos.mock';
import { HOY } from '../../../data/conversaciones.mock';
import { Contrato } from '../../../interfaces/contrato';
import { ConversacionesStore } from '../../../state/conversaciones.store';
import { aniosTxt, esp, estadoOficialDe, retiro } from '../../../utils/calculos';
import { deIso, fechaConAnio, iso, pesos } from '../../../utils/formato';
import { repartoDelRetiro } from '../../../utils/portafolios-cerrados';
import { fuenteCifras, porCumplir, textoPlazo } from '../../../utils/simulacion';
import { AportesPronto } from '../../simulacion/aportes-pronto/aportes-pronto';
import { LineaFuente } from '../../simulacion/linea-fuente/linea-fuente';

/**
 * Pestaña Cálculo: el retiro paso a paso y de qué portafolios y aportes sale. Con la simulación de Skandia, sus cifras
 * (con la comisión, si la hay), lo que sale del contrato y la tabla de aportes en su orden.
 */
@Component({
  selector: 'nc-tab-calculo',
  imports: [Icono, LineaFuente, AportesPronto],
  templateUrl: './tab-calculo.html',
  styleUrl: './tab-calculo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabCalculo {
  private readonly store = inject(ConversacionesStore);
  readonly contrato = input.required<Contrato>();

  protected readonly pesos = pesos;
  protected readonly st = this.store.st;
  protected readonly especial = computed(() => esp(this.st()));
  protected readonly k = computed(() => retiro(this.st(), this.contrato()));
  /** Cobro por permanencia estimado para lo que recibe. */
  protected readonly permanencia = computed(() => ((this.contrato().perm ?? 0) * this.k().R) / MONTO_REFERENCIA);
  /** De qué portafolios sale: el valor total repartido entre los abiertos (de un portafolio cerrado no sale) */
  protected readonly porPortafolio = computed(() =>
    repartoDelRetiro(this.contrato().port, this.k().D, iso(HOY)),
  );
  protected readonly tramos = computed(() => {
    const k = this.k();
    return (
      [
        ['Exento', k.ex],
        ['Sin retención al retirar', k.sr],
        ['Con retención contingente', k.cc],
      ] as const
    ).filter((x) => x[1] > 0.5);
  });
  protected readonly anios = computed(() => aniosTxt(this.contrato(), this.k()));

  // ---- Simulación de Skandia ----
  private readonly estado = computed(() => estadoOficialDe(this.st(), this.contrato()));
  /** Mientras llega la simulación, las cifras van en esqueleto. */
  protected readonly cargando = computed(() => this.estado()?.estado === 'cargando');
  protected readonly fuente = computed(() => fuenteCifras(this.k(), this.estado()));
  private readonly oficial = computed(() => this.k().oficial ?? null);
  protected readonly sale = computed(() => {
    const o = this.oficial();
    return o ? TEXTOS_SIMULACION.saleDelContrato(pesos(o.capital), pesos(o.rendimientos)) : null;
  });
  /** Aportes que cumplen pronto el beneficio tributario o la permanencia (6 meses o menos). */
  protected readonly pronto = computed(() => {
    const o = this.oficial();
    return o ? porCumplir(o) : [];
  });
  /** Tabla de aportes en el orden de la simulación; la columna «Permanencia» solo si algún aporte la trae. */
  protected readonly tabla = computed(() => {
    const o = this.oficial();
    if (!o) return null;
    const pronto = this.pronto();
    const destacado = (i: number, tipo: 'beneficio' | 'permanencia'): boolean =>
      pronto.some((p) => p.aporte === o.aportes[i] && p.tipo === tipo);
    return {
      permanencia: o.aportes.some((a) => a.faltaPermanencia),
      filas: o.aportes.map((a, i) => ({
        i,
        fecha: fechaConAnio(deIso(a.fecha)),
        capital: pesos(a.capital),
        rendimientos: pesos(a.rendimientos),
        retenciones: pesos(a.contingente + a.retencion),
        beneficio: a.faltaBeneficio ? textoPlazo(a.faltaBeneficio) : '—',
        permanencia: a.faltaPermanencia ? textoPlazo(a.faltaPermanencia) : '—',
        beneficioPronto: destacado(i, 'beneficio'),
        permanenciaPronto: destacado(i, 'permanencia'),
      })),
    };
  });
}
