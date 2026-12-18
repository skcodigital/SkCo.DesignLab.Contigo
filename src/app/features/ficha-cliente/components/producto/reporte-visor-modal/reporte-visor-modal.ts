import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, model, signal, viewChild } from '@angular/core';

/** Pasos de zoom del visor, en %. */
export const ZOOMS = [50, 75, 90, 100, 110, 125, 150, 175, 200] as const;

/** Estilos que se agregan al reporte dentro del visor: fondo gris de visor de PDF y la hoja como papel. */
const ESTILO_VISOR = `
  body { background: #525659 !important; }
  .acciones { display: none !important; }
  .hoja { margin: 16px auto !important; box-shadow: 0 2px 10px rgba(0,0,0,.45); }
  @media print { body { background: #fff !important; } .hoja { box-shadow: none; margin: 0 !important; } }`;

/** Alto de una hoja carta en proporción a su ancho (11 / 8,5). */
const PROPORCION_CARTA = 11 / 8.5;

/**
 * Visor del «Reporte de fuerza de ventas», como el visor de PDF del navegador: barra oscura con el nombre del
 * archivo, página actual / total, zoom (− 100% +), descargar, imprimir y cerrar; debajo, el reporte sobre fondo gris.
 * Descargar e imprimir abren la impresión del navegador, desde donde se guarda en PDF.
 */
@Component({
  selector: 'nc-reporte-visor-modal',
  templateUrl: './reporte-visor-modal.html',
  styleUrl: './reporte-visor-modal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'abierta() && cerrar()' },
})
export class ReporteVisorModal {
  readonly abierta = model(false);
  /** Documento HTML completo del reporte. */
  readonly html = input.required<string>();
  /** Nombre del archivo que se muestra en la barra. */
  readonly nombre = input.required<string>();

  private readonly velo = viewChild<ElementRef<HTMLElement>>('velo');
  private readonly caja = viewChild<ElementRef<HTMLElement>>('caja');
  private readonly marco = viewChild<ElementRef<HTMLIFrameElement>>('marco');

  protected readonly zoom = signal(100);
  protected readonly pagina = signal(1);
  protected readonly paginas = signal(1);
  protected readonly menos = computed(() => this.zoom() > ZOOMS[0]);
  protected readonly mas = computed(() => this.zoom() < ZOOMS[ZOOMS.length - 1]);

  private volverA: HTMLElement | null = null;
  private movida: HTMLElement | null = null;

  constructor() {
    // El reporte se pone por código: el enlace [srcdoc] de Angular lo sanitiza y le quita los estilos.
    // La modal se pasa al <body>: el panel de la ficha tiene su propio z-index y la dejaba debajo de la cabecera.
    afterRenderEffect(() => {
      const velo = this.velo()?.nativeElement;
      if (velo && velo.parentElement !== document.body) {
        document.body.appendChild(velo);
        this.movida = velo;
      }
    });
    // Si la ficha se cierra con la modal abierta, Angular no la quita del <body>: se quita aquí.
    inject(DestroyRef).onDestroy(() => this.movida?.remove());
    afterRenderEffect(() => {
      const marco = this.marco()?.nativeElement;
      const html = this.html();
      if (marco && marco.srcdoc !== html) marco.srcdoc = html;
    });
  }

  /** Al cargar el reporte: aplica el estilo de visor y el zoom, y cuenta las páginas. */
  protected cargado(): void {
    const doc = this.documento();
    if (!doc) return;
    if (!doc.getElementById('estilo-visor')) {
      const s = doc.createElement('style');
      s.id = 'estilo-visor';
      s.textContent = ESTILO_VISOR;
      doc.head.appendChild(s);
    }
    doc.defaultView?.addEventListener('scroll', () => this.medir());
    this.aplicarZoom();
    if (!this.volverA) this.enfocar();
  }

  protected acercar(): void {
    const sig = ZOOMS.find((z) => z > this.zoom());
    if (sig) this.cambiarZoom(sig);
  }

  protected alejar(): void {
    const ant = [...ZOOMS].reverse().find((z) => z < this.zoom());
    if (ant) this.cambiarZoom(ant);
  }

  /** Descargar e imprimir abren la impresión del navegador («Guardar como PDF»). */
  protected imprimir(): void {
    const w = this.marco()?.nativeElement.contentWindow;
    if (w) {
      w.focus();
      w.print();
    }
  }

  protected cerrar(): void {
    this.abierta.set(false);
    this.zoom.set(100);
    this.pagina.set(1);
    const destino = this.volverA;
    this.volverA = null;
    if (destino?.isConnected) destino.focus();
  }

  protected clicVelo(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cerrar();
  }

  /** Mantiene el foco dentro de la modal con Tab / Shift+Tab. */
  protected atraparFoco(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;
    const focos = [...(this.caja()?.nativeElement.querySelectorAll<HTMLElement>('button:not([disabled]), iframe') ?? [])];
    const primero = focos[0];
    const ultimo = focos[focos.length - 1];
    if (e.shiftKey && document.activeElement === primero) {
      e.preventDefault();
      ultimo?.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero?.focus();
    }
  }

  private enfocar(): void {
    this.volverA = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.caja()?.nativeElement.querySelector<HTMLElement>('.rv-cerrar')?.focus();
  }

  private cambiarZoom(z: number): void {
    this.zoom.set(z);
    this.aplicarZoom();
  }

  private aplicarZoom(): void {
    const doc = this.documento();
    if (!doc?.body) return;
    doc.body.style.setProperty('zoom', String(this.zoom() / 100));
    this.medir();
  }

  /** Página actual y total, con hojas tamaño carta del ancho de la hoja del reporte. */
  private medir(): void {
    const doc = this.documento();
    const hoja = doc?.querySelector<HTMLElement>('.hoja');
    if (!doc || !hoja || !hoja.offsetWidth) return;
    const z = this.zoom() / 100;
    const alto = hoja.offsetWidth * PROPORCION_CARTA * z;
    const total = Math.max(1, Math.ceil((hoja.offsetHeight * z) / alto));
    const y = doc.defaultView?.scrollY ?? 0;
    const vista = doc.defaultView?.innerHeight ?? 0;
    const fin = y + vista >= doc.documentElement.scrollHeight - 4;
    this.paginas.set(total);
    this.pagina.set(fin ? total : Math.min(total, Math.floor((y + vista / 3) / alto) + 1));
  }

  private documento(): Document | null {
    return this.marco()?.nativeElement.contentDocument ?? null;
  }
}
