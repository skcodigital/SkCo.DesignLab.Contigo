import { ChangeDetectionStrategy, Component, computed, inject, input, model, signal } from '@angular/core';
import type { ComposicionCliente, Parte } from '../../../../logica/portafolios/composicion-cliente';
import {
  conVariosContratos,
  detalleContrato,
  etiquetaBarraContrato,
  fondoDe,
  notaComposicion,
  type ContratoInvertido,
} from '../../../../logica/portafolios/en-que-esta-invertido';
import { fmtPct, fmtPesosCorto } from '../../../../logica/portafolios/formato';
import { DonaComposicion } from '../../../../piezas/dona-composicion/dona-composicion';
import {
  AYUDA_DIVERSIFICACION,
  ETIQUETA_DIVERSIFICACION,
  type NivelDiversificacion,
  nivelesDiversificacion,
} from '../../../../logica/estrategia/diversificacion';
import { DatosEstrategia } from '../../../../state/datos-estrategia';

/** Una etiqueta de la barra de un contrato: más o menos diversificado, mejor o menor desempeño */
interface EtiquetaContrato {
  texto: string;
  nivel: NivelDiversificacion;
  ayuda: string;
}

/** La barra de un contrato en «Por contrato» */
interface BarraContrato {
  numero: string;
  nombre: string;
  color: string | null;
  etiqueta: string;
  /** El total o la parte bajo el cursor */
  detalle: string;
  partes: Parte[];
  etiquetas: EtiquetaContrato[];
}

/**
 * La composición de «En qué está invertido» (Composicion de WN): la torta y la lista de partes, una barra por contrato
 * cuando hay varios con saldo y la nota de dónde sale. Al pasar el cursor por una parte (en la torta, la lista o una
 * barra) las demás se apagan.
 */
@Component({
  selector: 'nc-es-composicion',
  imports: [DonaComposicion],
  templateUrl: './composicion.html',
  styleUrl: './composicion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Composicion {
  private readonly datos = inject(DatosEstrategia);
  readonly c = input.required<ComposicionCliente>();
  readonly contratos = input.required<ContratoInvertido[]>();
  /** La parte bajo el cursor */
  readonly activa = model.required<string | null>();
  readonly saldoAl = input<string | null>(null);

  /** La parte vista en la barra de un contrato (al pasar el cursor o tocarla) */
  private readonly detalle = signal<{ contrato: string; parte: Parte } | null>(null);

  protected readonly fondo = fondoDe;
  protected readonly pct = fmtPct;
  protected readonly corto = fmtPesosCorto;

  protected readonly conVarios = computed(() => conVariosContratos(this.c()));
  protected readonly barras = computed<BarraContrato[]>(() => {
    const colores = new Map(this.contratos().map((x) => [x.numero, x.color]));
    const visto = this.detalle();
    const div = nivelesDiversificacion(this.datos.diversificacion());
    const etiquetas = (n: string): EtiquetaContrato[] => {
      const r: EtiquetaContrato[] = [];
      const d = div.get(n);
      if (d) r.push({ texto: ETIQUETA_DIVERSIFICACION[d], nivel: d, ayuda: AYUDA_DIVERSIFICACION });
      // «Mejor / Menor desempeño» se quitó: la rentabilidad va como cifra con su flecha
      return r;
    };
    return this.c()
      .contratos.filter((x) => x.total > 0)
      .map((x) => ({
        numero: x.numero,
        nombre: x.nombre,
        color: colores.get(x.numero) ?? null,
        etiqueta: etiquetaBarraContrato(x),
        detalle: detalleContrato(x, visto?.contrato === x.numero ? visto.parte : null),
        partes: x.partes.filter((p) => p.valor > 0),
        etiquetas: etiquetas(x.numero),
      }));
  });
  protected readonly nota = computed(() => notaComposicion(this.c(), this.saldoAl()));

  protected apagada(id: string): boolean {
    const a = this.activa();
    return a !== null && a !== id;
  }

  protected ver(contrato: string, parte: Parte, activar: boolean): void {
    this.detalle.set({ contrato, parte });
    if (activar) this.activa.set(parte.id);
  }

  protected soltarBarra(): void {
    this.detalle.set(null);
    this.activa.set(null);
  }
}
