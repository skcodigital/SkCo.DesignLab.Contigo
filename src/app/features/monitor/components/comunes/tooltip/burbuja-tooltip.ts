import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, signal } from '@angular/core';

/** Lado del elemento donde aparece el tooltip (`placement` de ng-bootstrap; `start` = izquierda). */
export type PosicionTooltip = 'top' | 'bottom' | 'left' | 'right' | 'start';

/** Rectángulo del elemento que abre el tooltip, en coordenadas de la ventana. */
export interface RectAncla {
  top: number;
  left: number;
  width: number;
  height: number;
}

/**
 * Burbuja del tooltip (`ngbTooltip` de Bootstrap 5): fondo negro al 90 %, texto blanco de 14px y flecha. La crea
 * la directiva `ncMonTooltip`; va fija en la ventana para que no la recorte el scroll de una tabla.
 */
@Component({
  selector: 'nc-mon-burbuja-tooltip',
  templateUrl: './burbuja-tooltip.html',
  styleUrl: './burbuja-tooltip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'tooltip',
    '[class]': 'guia() ? \'\' : lado()',
    '[class.ancha]': 'ancha()',
    '[class.guia]': 'guia()',
    '[style.top.px]': 'guia() ? lugar().top : punto().top',
    '[style.left.px]': 'guia() ? lugar().left : punto().left',
    '[style.visibility]': 'guia() && !medida() ? \'hidden\' : null',
  },
})
export class BurbujaTooltip {
  readonly texto = input.required<string>();
  readonly ancla = input.required<RectAncla>();
  readonly posicion = input<PosicionTooltip>('top');
  /** `tooltip-header-wide` de producción: hasta 400px, alineado a la izquierda y respetando saltos de línea. */
  readonly ancha = input(false);
  /**
   * «Plain Tooltip» de varias líneas de la librería Componentes 2.0 (Figma Portal Clientes 2.0, 62109:42141): fondo
   * Feedback/Standby/Dark #444, texto blanco Open Sans 14/22, 250px de ancho, relleno 4px 8px, esquinas de 4px, sin flecha.
   */
  readonly guia = input(false);

  protected readonly lado = computed(() => {
    const p = this.posicion();
    return p === 'start' ? 'left' : p;
  });

  /** Tamaño de la burbuja de la guía, medido en el primer dibujo (mientras tanto va oculta). */
  protected readonly medida = signal<{ w: number; h: number } | null>(null);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  /**
   * Tooltip de la guía: se ubica en el primer lado donde cabe completo (el pedido, el contrario, izquierda, derecha),
   * a 8px del ícono y a 12px como mínimo del borde de la ventana. Si no cabe en ninguno, va donde hay más espacio.
   */
  protected readonly lugar = computed(() => {
    const a = this.ancla();
    const t = this.medida() ?? { w: 0, h: 0 };
    const m = 12;
    const g = 8;
    const W = innerWidth;
    const H = innerHeight;
    const cx = a.left + a.width / 2 - t.w / 2;
    const cy = a.top + a.height / 2 - t.h / 2;
    const lados = {
      top: { top: a.top - g - t.h, left: cx, cabe: a.top - g - t.h >= m, espacio: a.top },
      bottom: { top: a.top + a.height + g, left: cx, cabe: a.top + a.height + g + t.h <= H - m, espacio: H - a.top - a.height },
      left: { top: cy, left: a.left - g - t.w, cabe: a.left - g - t.w >= m, espacio: 0 },
      right: { top: cy, left: a.left + a.width + g, cabe: a.left + a.width + g + t.w <= W - m, espacio: 0 },
    };
    const pedido = this.lado();
    const contrario = ({ top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const)[pedido];
    const orden = [pedido, contrario, 'left', 'right', 'top', 'bottom'] as const;
    const elegido =
      orden.map((k) => lados[k]).find((l) => l.cabe) ?? (lados.top.espacio > lados.bottom.espacio ? lados.top : lados.bottom);
    const limitar = (v: number, max: number) => Math.min(Math.max(v, m), Math.max(m, max));
    return { top: limitar(elegido.top, H - m - t.h), left: limitar(elegido.left, W - m - t.w) };
  });

  constructor() {
    afterRenderEffect(() => {
      if (!this.guia() || this.medida()) return;
      const r = this.el.nativeElement.getBoundingClientRect();
      this.medida.set({ w: r.width, h: r.height });
    });
  }

  protected readonly punto = computed(() => {
    const a = this.ancla();
    switch (this.lado()) {
      case 'bottom':
        return { top: a.top + a.height, left: a.left + a.width / 2 };
      case 'left':
        return { top: a.top + a.height / 2, left: a.left };
      case 'right':
        return { top: a.top + a.height / 2, left: a.left + a.width };
      default:
        return { top: a.top, left: a.left + a.width / 2 };
    }
  });
}
