import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
  WritableSignal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { AvisoStore } from '@core/state/aviso.store';
import { MovimientoDetalleModal } from '@features/ficha-cliente/components/producto/movimiento-detalle-modal/movimiento-detalle-modal';
import {
  COLUMNAS_MOV_MF,
  columnasVisibles,
  deTipo,
  esFiltroAporte,
  FiltrosMovMf,
  filtrarMovMf,
  filtrosActivos,
  filtrosIniciales,
  FiltroTipoMf,
  grupoDe,
  MovimientoMf,
  OPCIONES_APORTE,
  OPCIONES_RETIRO,
  OPCR_TODAS,
  OrdenMovMf,
  paginasVisibles,
  PERIODOS_MOV_MF,
  PeriodoMf,
  textoCopiar,
  tieneDetalleMov,
  tipoVisible,
  TIPOS_MOV_MF,
} from '@features/ficha-cliente/utils/movimientos-mf';

type Tamano = 'todos' | '10' | '20' | '50';

/**
 * Sección Movimientos de Multifund (Figma 41663:44115, mejoras del prototipo «Nuevo Contigo» del 2026-11-30):
 * alerta de saldo sin perder permanencia, tipos de movimiento con conteo, «Más filtros» en panel lateral (velo blanco
 * 94 %), columnas según el tipo, orden por columna, tag «Vigente», copiar / descargar y paginación.
 */
@Component({
  selector: 'nc-producto-movimientos-mf',
  templateUrl: './producto-movimientos-mf.html',
  styleUrl: './producto-movimientos-mf.scss',
  imports: [MovimientoDetalleModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cerrarFiltros()' },
})
export class ProductoMovimientosMf {
  readonly movimientos = input.required<readonly MovimientoMf[]>();
  /** Número de contrato sin «#» (para copiar y descargar). */
  readonly contrato = input.required<string>();

  private readonly aviso = inject(AvisoStore);
  private readonly doc = inject(DOCUMENT);

  protected readonly tipos = TIPOS_MOV_MF;
  protected readonly periodos = PERIODOS_MOV_MF;
  protected readonly opcionesAporte = OPCIONES_APORTE;
  protected readonly opcionesRetiro = OPCIONES_RETIRO;
  protected readonly tipoVisible = tipoVisible;
  protected readonly tieneDetalle = tieneDetalleMov;
  /** Movimiento abierto en «Detalle del movimiento» (hoy, la sustitución de fondo). */
  protected readonly detalle = signal<MovimientoMf | null>(null);

  protected readonly filtros = signal<FiltrosMovMf>(filtrosIniciales());
  protected readonly orden = signal<OrdenMovMf>({ col: null, dir: 1 });
  protected readonly pagina = signal(1);
  protected readonly tamano = signal<Tamano>('todos');

  protected readonly conteo = computed(() => {
    const filas = this.movimientos();
    return Object.fromEntries(this.tipos.map((t) => [t.id, deTipo(filas, t.id).length])) as Record<FiltroTipoMf, number>;
  });
  protected readonly columnas = computed(() => columnasVisibles(this.filtros()));
  protected readonly lista = computed(() => filtrarMovMf(this.movimientos(), this.filtros(), this.orden()));
  private readonly porPagina = computed(() => {
    const t = this.tamano();
    return t === 'todos' ? Math.max(1, this.lista().length) : Number(t);
  });
  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.lista().length / this.porPagina())));
  protected readonly filas = computed(() => {
    const n = this.porPagina();
    const p = this.pagina();
    return this.lista().slice((p - 1) * n, p * n);
  });
  protected readonly numeros = computed(() => paginasVisibles(this.pagina(), this.totalPaginas()));
  protected readonly activos = computed(() => filtrosActivos(this.filtros()));
  protected readonly nombreTipo = computed(() => this.tipos.find((t) => t.id === this.filtros().tipo)?.nombre ?? '');
  /** Más de 9 columnas de datos: cada columna conserva su ancho y las que sobran quedan en el scroll lateral. */
  protected readonly extra = computed(() => this.columnas().length > 9);

  // ----- Panel «Más filtros»: borrador que solo se aplica con «Aplicar filtro» -----
  protected readonly panelAbierto = signal(false);
  protected readonly bTipo = signal<FiltroTipoMf>('todos');
  protected readonly bPeriodo = signal<PeriodoMf>('60');
  protected readonly bDesde = signal('2026-01-01');
  protected readonly bHasta = signal('2026-11-30');
  protected readonly bOpc = signal<ReadonlySet<string>>(new Set());
  protected readonly bOpcr = signal<ReadonlySet<string>>(new Set());
  protected readonly bCols = signal<ReadonlySet<string>>(new Set());
  protected readonly bGrupoCols = computed(() => COLUMNAS_MOV_MF[grupoDe(this.bTipo())]);
  protected readonly bEsAporte = computed(() => esFiltroAporte(this.bTipo()));
  protected readonly todasOpc = computed(() => this.bOpc().size === OPCIONES_APORTE.length);
  protected readonly todasOpcr = computed(() => this.bOpcr().size === OPCR_TODAS.length);
  protected readonly todasCols = computed(() => this.bCols().size === this.bGrupoCols().length);

  private readonly velo = viewChild<ElementRef<HTMLElement>>('velo');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private movida: HTMLElement | null = null;
  private readonly seccionCols = viewChild<ElementRef<HTMLElement>>('seccionCols');
  private volver: HTMLElement | null = null;

  constructor() {
    // El panel se pasa al <body>: el panel de la ficha tiene su propio z-index y lo dejaba debajo de la cabecera.
    afterRenderEffect(() => {
      const velo = this.velo()?.nativeElement;
      if (velo && velo.parentElement !== this.doc.body) {
        this.doc.body.appendChild(velo);
        this.movida = velo;
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.doc.body.style.overflow = '';
      this.movida?.remove();
    });
  }

  protected verDetalle(m: MovimientoMf): void {
    if (tieneDetalleMov(m)) this.detalle.set(m);
  }

  protected elegirTipo(k: FiltroTipoMf): void {
    this.filtros.update((f) => ({ ...f, tipo: k }));
    this.pagina.set(1);
  }

  protected ordenar(col: string): void {
    this.orden.update((o) => (o.col === col ? { col, dir: o.dir === 1 ? -1 : 1 } : { col, dir: 1 }));
    this.pagina.set(1);
  }

  protected cambiarTamano(v: string): void {
    this.tamano.set(v as Tamano);
    this.pagina.set(1);
  }

  protected irA(p: number): void {
    this.pagina.set(Math.min(this.totalPaginas(), Math.max(1, p)));
  }

  protected limpiar(): void {
    this.filtros.set(filtrosIniciales());
    this.orden.set({ col: null, dir: 1 });
    this.pagina.set(1);
  }

  protected descargar(): void {
    this.aviso.mostrar(`Descargando los movimientos del contrato #${this.contrato()}.`);
  }

  protected enConstruccion(que: string): void {
    this.aviso.mostrar(`${que}: en construcción.`);
  }

  protected async copiar(): Promise<void> {
    const s = textoCopiar(this.contrato(), this.filtros().tipo, this.columnas(), this.filas());
    try {
      await navigator.clipboard.writeText(s);
    } catch {
      /* sin permiso de portapapeles: el aviso igual orienta al asesor */
    }
    this.aviso.mostrar('Copiaste los movimientos de esta página. Puedes pegarlos en Excel o en un correo.');
  }

  // ----- Panel -----
  protected abrirFiltros(enColumnas: boolean): void {
    const f = this.filtros();
    this.volver = this.doc.activeElement as HTMLElement | null;
    this.bTipo.set(f.tipo);
    this.bPeriodo.set(f.periodo);
    if (f.desde) this.bDesde.set(f.desde);
    if (f.hasta) this.bHasta.set(f.hasta);
    this.bOpc.set(new Set(f.opc));
    this.bOpcr.set(new Set(f.opcr));
    this.bCols.set(new Set(f.cols[grupoDe(f.tipo)]));
    this.panelAbierto.set(true);
    this.doc.body.style.overflow = 'hidden';
    setTimeout(() => {
      if (enColumnas) this.seccionCols()?.nativeElement.scrollIntoView({ block: 'start' });
      this.panel()?.nativeElement.querySelector<HTMLElement>('.mvf-x')?.focus();
    });
  }

  cerrarFiltros(): void {
    if (!this.panelAbierto()) return;
    this.panelAbierto.set(false);
    this.doc.body.style.overflow = '';
    this.volver?.focus();
  }

  protected elegirTipoBorrador(k: FiltroTipoMf): void {
    this.bTipo.set(k);
    this.bCols.set(new Set(this.filtros().cols[grupoDe(k)]));
  }

  protected alternar(s: WritableSignal<ReadonlySet<string>>, id: string): void {
    s.update((x) => {
      const n = new Set(x);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  protected todas(s: WritableSignal<ReadonlySet<string>>, ids: readonly string[], on: boolean): void {
    s.set(new Set(on ? ids : []));
  }

  protected idsColumnas(): readonly string[] {
    return this.bGrupoCols().map((c) => c.id);
  }

  protected readonly idsAporte = OPCIONES_APORTE.map((o) => o.id);
  protected readonly idsRetiro = OPCR_TODAS;

  protected aplicar(): void {
    const tipo = this.bTipo();
    const g = grupoDe(tipo);
    const marcadas = this.bCols();
    this.filtros.update((f) => ({
      ...f,
      tipo,
      periodo: this.bPeriodo(),
      desde: this.bPeriodo() === 'custom' ? this.bDesde() : '',
      hasta: this.bPeriodo() === 'custom' ? this.bHasta() : '',
      opc: new Set(this.bOpc()),
      opcr: new Set(this.bOpcr()),
      cols: { ...f.cols, [g]: new Set(marcadas.size ? marcadas : ['tipo']) },
    }));
    this.pagina.set(1);
    this.cerrarFiltros();
  }

  protected clicVelo(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cerrarFiltros();
  }

  /** Mantiene el foco dentro del panel. */
  protected atraparFoco(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;
    const el = this.panel()?.nativeElement;
    if (!el) return;
    const f = [...el.querySelectorAll<HTMLElement>('button,select,input')].filter((x) => x.offsetParent !== null);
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
