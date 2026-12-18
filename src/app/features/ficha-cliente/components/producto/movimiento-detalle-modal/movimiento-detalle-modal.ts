import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { MovimientoMf, pesos, pesosDec, unidadesMov } from '@features/ficha-cliente/utils/movimientos-mf';

/**
 * Modal «Detalle del movimiento» de Multifund, con el mismo diseño del de Transferencia en Contigo: etiqueta del tipo,
 * ícono, contrato, fecha efectiva, valor de la transacción y la tabla «Detalle de unidades» (portafolio, tipo, unidades,
 * valor unidad y total). Hoy lo usa la Sustitución de fondo; los datos son los del detalle de Pipeline 2.
 * Se pasa al <body> porque el panel de la ficha tiene su propio z-index.
 */
@Component({
  selector: 'nc-movimiento-detalle-modal',
  templateUrl: './movimiento-detalle-modal.html',
  styleUrl: './movimiento-detalle-modal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cerrar.emit()' },
})
export class MovimientoDetalleModal {
  readonly mov = input.required<MovimientoMf>();
  /** Número de contrato sin «#». */
  readonly contrato = input.required<string>();
  readonly cerrar = output<void>();

  protected readonly pesos = pesos;
  protected readonly pesosDec = pesosDec;
  protected readonly unidadesMov = unidadesMov;

  private readonly doc = inject(DOCUMENT);
  private readonly velo = viewChild.required<ElementRef<HTMLElement>>('velo');
  private readonly caja = viewChild.required<ElementRef<HTMLElement>>('caja');
  private readonly volver = this.doc.activeElement as HTMLElement | null;
  private movido: HTMLElement | null = null;

  constructor() {
    let listo = false;
    afterRenderEffect(() => {
      const velo = this.velo().nativeElement;
      if (listo) return;
      listo = true;
      this.movido = velo;
      this.doc.body.appendChild(velo);
      this.doc.body.style.overflow = 'hidden';
      velo.querySelector<HTMLElement>('.md-x')?.focus();
    });
    inject(DestroyRef).onDestroy(() => {
      this.doc.body.style.overflow = '';
      this.movido?.remove();
      this.volver?.focus();
    });
  }

  protected clicVelo(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cerrar.emit();
  }

  /** Mantiene el foco dentro del modal. */
  protected atraparFoco(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;
    const f = [...this.caja().nativeElement.querySelectorAll<HTMLElement>('button,[tabindex="0"]')];
    const a = f[0];
    const z = f[f.length - 1];
    if (e.shiftKey && this.doc.activeElement === a) {
      e.preventDefault();
      z.focus();
    } else if (!e.shiftKey && this.doc.activeElement === z) {
      e.preventDefault();
      a.focus();
    }
  }
}
