import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ARIA_PESTANAS_DETALLE,
  etiquetaLoTiene,
  FondoAbierto,
  fondoDelCatalogo,
  PESTANAS_DETALLE,
  PestanaDetalle,
  subtituloDetalle,
} from '../../logica/estrategia/detalle-fondo';
import { DatosEstrategia } from '../../state/datos-estrategia';
import { DesempenoFondo } from './desempeno/desempeno-fondo';
import { EnQueInvierte } from './en-que-invierte/en-que-invierte';

let siguiente = 0;

const ENFOCABLES = 'button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])';

/**
 * El detalle de un portafolio Skandia en la revisión de estrategia (DetalleFondo de Wealth Navigator), con la anatomía
 * del detalle de Monitor: título, «Lo tiene hoy», pestañas «Desempeño» y «En qué invierte». Es un diálogo modal sobre el
 * journey: velo propio, foco al abrir y atrapado dentro, Escape lo cierra sin cerrar el journey y el foco vuelve a
 * donde estaba. Se muestra cuando `abierto` no es null. Lo usan Autogestión y «Cómo le fue».
 */
@Component({
  selector: 'nc-es-detalle-fondo',
  imports: [DesempenoFondo, EnQueInvierte],
  templateUrl: './detalle-fondo.html',
  styleUrl: './detalle-fondo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetalleFondo {
  private readonly datos = inject(DatosEstrategia);
  private readonly doc = inject(DOCUMENT);

  readonly abierto = input.required<FondoAbierto | null>();
  /** onCerrar de WN */
  readonly cerrar = output<void>();

  protected readonly id = `nc-es-detalle-fondo-${++siguiente}`;
  protected readonly pestanas = PESTANAS_DETALLE;
  protected readonly ariaPestanas = ARIA_PESTANAS_DETALLE;
  /** Cada portafolio que se abre empieza en «Desempeño» */
  protected readonly pestana = linkedSignal<FondoAbierto | null, PestanaDetalle>({
    source: this.abierto,
    computation: () => 'desempeno',
  });

  protected readonly cabecera = computed(() => {
    const f = this.abierto();
    if (!f) return null;
    return {
      etiqueta: etiquetaLoTiene(f.delCliente),
      subtitulo: subtituloDetalle(fondoDelCatalogo(this.datos.catalogo(), f.id), f.producto),
      portafolio: { id: f.id, nombre: f.nombre, producto: f.producto ?? null },
    };
  });

  private readonly velo = viewChild<ElementRef<HTMLElement>>('velo');
  private readonly caja = viewChild<ElementRef<HTMLElement>>('caja');
  private volverA: HTMLElement | null = null;

  constructor() {
    // El journey anima su tarjeta con transform, que encierra a los `position: fixed`: al abrir, el velo se lleva al
    // body para cubrir toda la pantalla, como el portal del Dialog de WN (lo mismo que la carta del 4x1000)
    afterRenderEffect(() => {
      const velo = this.velo()?.nativeElement;
      if (velo && velo.parentElement !== this.doc.body) this.doc.body.appendChild(velo);
    });
    // Al abrir: recuerda dónde estaba el foco y lo lleva a la pestaña elegida; al cerrar, lo devuelve
    afterRenderEffect(() => {
      const abierto = this.abierto() !== null;
      const caja = this.caja()?.nativeElement;
      untracked(() => {
        if (abierto && caja && !caja.contains(this.doc.activeElement)) {
          this.volverA ??= this.doc.activeElement as HTMLElement | null;
          (caja.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]') ?? caja).focus();
        } else if (!abierto && this.volverA) {
          const destino = this.volverA;
          this.volverA = null;
          if (destino.isConnected) destino.focus();
        }
      });
    });
  }

  protected clicVelo(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cerrar.emit();
  }

  /** Escape cierra solo el detalle (no el journey); Tab y Shift+Tab no salen del diálogo */
  protected tecla(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      this.cerrar.emit();
      return;
    }
    if (e.key !== 'Tab') return;
    const caja = this.caja()?.nativeElement;
    if (!caja) return;
    const focos = [...caja.querySelectorAll<HTMLElement>(ENFOCABLES)].filter(
      (x) => !x.hasAttribute('disabled') && x.offsetParent !== null,
    );
    const primero = focos[0];
    const ultimo = focos[focos.length - 1];
    const activo = this.doc.activeElement;
    if (e.shiftKey && (activo === primero || activo === caja)) {
      e.preventDefault();
      ultimo?.focus();
    } else if (!e.shiftKey && activo === ultimo) {
      e.preventDefault();
      primero?.focus();
    }
  }
}
