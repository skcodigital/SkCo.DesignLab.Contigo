import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
  WritableSignal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { AvisoStore } from '@core/state/aviso.store';
import { ClienteModal, DatoCliente } from '@features/mis-clientes/components/cliente-modal/cliente-modal';
import { ProductosModal } from '@features/mis-clientes/components/productos-modal/productos-modal';
import { Tooltip } from '@features/monitor/components/comunes/tooltip/tooltip';
import { COLUMNAS, COLUMNAS_POR_DEFECTO, ColumnaVista, IdColumna } from '@features/mis-clientes/data/columnas';
import {
  CLIENTES,
  ClienteCartera,
  IdOportunidad,
  OPORTUNIDADES,
  PerfilRiesgo,
  Segmento,
  SEGMENTOS,
  TOTAL_CLIENTES,
} from '@features/mis-clientes/data/mis-clientes.mock';
import {
  avisoCumple,
  celular,
  diasParaCumple,
  edad,
  fechaCorta,
  fechaVinculacion,
  filtrarClientes,
  pesos,
  porcentaje,
  portafolios,
  tieneMfund,
} from '@features/mis-clientes/utils/cartera';
import { sanearColumnas } from '@features/mis-clientes/utils/columnas';

/** Acciones que aún no existen en el laboratorio. */
const AVISO = 'Esta acción aún no está en el laboratorio.';

/** Preferencia del asesor (solo en este navegador). */
const CLAVE_COLUMNAS = 'nc-mis-clientes-columnas';
const DEF = new Map(COLUMNAS.map((c) => [c.id, c]));

function leerColumnas(): ColumnaVista[] {
  try {
    const guardado = localStorage.getItem(CLAVE_COLUMNAS);
    return sanearColumnas(guardado ? JSON.parse(guardado) : null);
  } catch {
    return [...COLUMNAS_POR_DEFECTO];
  }
}

/** Copia con un campo temporal cuando el navegador no permite la API del portapapeles. */
function copiarConSeleccion(texto: string): boolean {
  const campo = document.createElement('textarea');
  campo.value = texto;
  campo.setAttribute('readonly', '');
  campo.style.position = 'fixed';
  campo.style.opacity = '0';
  document.body.appendChild(campo);
  campo.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  campo.remove();
  return ok;
}

const RIESGOS: readonly PerfilRiesgo[] = ['Conservador', 'Moderado', 'Agresivo'];
const OPCIONES_MFUND = [
  { id: 'si', nombre: 'Con MFund' },
  { id: 'no', nombre: 'Sin MFund' },
] as const;
type OpcionMfund = (typeof OPCIONES_MFUND)[number]['id'];

/** Fila de la tabla: el cliente con sus datos ya formateados. */
function aFila(c: ClienteCartera, hoy: Date) {
  return {
    ...c,
    nacio: fechaCorta(c.nacimiento),
    edad: edad(c.nacimiento, hoy),
    cumple: avisoCumple(diasParaCumple(c.nacimiento, hoy)),
    mfund: tieneMfund(c),
    vinculo: fechaVinculacion(c),
    tir: porcentaje(c.tirMfund),
    portafolios: portafolios(c),
  };
}
type Fila = ReturnType<typeof aFila>;

/** «Mis clientes» · vista tabla: oportunidades, filtros, selección múltiple y la cartera. */
@Component({
  selector: 'nc-tabla-clientes',
  imports: [RouterLink, ProductosModal, ClienteModal, Tooltip],
  templateUrl: './tabla-clientes.html',
  styleUrl: './tabla-clientes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cerrarFiltros()' },
})
export class TablaClientes {
  private readonly aviso = inject(AvisoStore);
  private readonly doc = inject(DOCUMENT);

  protected readonly oportunidades = OPORTUNIDADES;
  protected readonly segmentos = SEGMENTOS;
  protected readonly total = TOTAL_CLIENTES.toLocaleString('es-CO').replace(/,/g, '.');
  /** Ficha del cliente (en el laboratorio hay una sola ficha de ejemplo). */
  protected readonly rutaFicha = `/${RUTAS.ficha}`;
  protected readonly pesos = pesos;
  protected readonly celular = celular;
  protected readonly miles = (n: number) => n.toLocaleString('es-CO').replace(/,/g, '.');

  /** Columnas: orden y visibilidad elegidos por el asesor. */
  protected readonly columnas = signal<readonly ColumnaVista[]>(leerColumnas());
  protected readonly vistas = computed(() =>
    this.columnas()
      .filter((c) => c.visible)
      .map((c, i) => {
        const d = DEF.get(c.id)!;
        const clase = [d.alinear ?? '', d.bloque && i > 0 ? 'mc-ini' : '', 'nw'].filter(Boolean).join(' ');
        return { id: c.id, titulo: d.titulo, clase, ayuda: d.ayuda };
      }),
  );

  protected readonly texto = signal('');
  /** Oportunidad preseleccionada (p. ej. al venir desde «Ver los clientes monoproducto»). */
  readonly oportunidadInicial = input<IdOportunidad | null>(null);
  protected readonly oportunidad = linkedSignal(() => this.oportunidadInicial());
  protected readonly segmento = signal<'Todos' | Segmento>('Todos');
  /** Filtros del panel «Más filtros» (aplicados). */
  protected readonly riesgos = signal<ReadonlySet<PerfilRiesgo>>(new Set());
  protected readonly mfundFiltro = signal<ReadonlySet<OpcionMfund>>(new Set());
  protected readonly activos = computed(() => this.riesgos().size + this.mfundFiltro().size);
  protected readonly seleccion = signal<ReadonlySet<string>>(new Set());
  /** Cliente cuyos productos se ven en la modal. */
  protected readonly detalle = signal<ClienteCartera | null>(null);
  private volverA: HTMLElement | null = null;

  /** Fecha de referencia para la edad y los cumpleaños (la de hoy). */
  private readonly hoy = new Date();

  protected readonly filas = computed(() =>
    filtrarClientes(CLIENTES, {
      texto: this.texto(),
      oportunidad: this.oportunidad(),
      segmento: this.segmento(),
      riesgos: this.riesgos(),
      mfund: this.mfundFiltro(),
    }).map((c) => aFila(c, this.hoy)),
  );
  protected readonly oportunidadActiva = computed(() => OPORTUNIDADES.find((x) => x.id === this.oportunidad()) ?? null);
  protected readonly resumen = computed(() => {
    const n = this.filas().length;
    return n + (n === 1 ? ' cliente en esta página' : ' clientes en esta página');
  });
  protected readonly todosMarcados = computed(
    () => this.filas().length > 0 && this.filas().every((c) => this.seleccion().has(c.cc)),
  );

  constructor() {
    effect(() => {
      const cols = this.columnas();
      try {
        localStorage.setItem(CLAVE_COLUMNAS, JSON.stringify(cols));
      } catch {
        /* sin almacenamiento: la preferencia dura lo que dure la página */
      }
    });
    // El panel se pasa al <body> para quedar sobre la cabecera y el menú, como en Movimientos.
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

  // ----- Panel «Más filtros»: borrador que solo se aplica con «Aplicar filtro» -----
  protected readonly opcionesRiesgo = RIESGOS;
  protected readonly opcionesMfund = OPCIONES_MFUND;
  protected readonly defColumnas = COLUMNAS;
  protected readonly idsColumnas = COLUMNAS.map((c) => c.id);
  protected readonly panelAbierto = signal(false);
  protected readonly bSegmento = signal<'Todos' | Segmento>('Todos');
  protected readonly bRiesgos = signal<ReadonlySet<string>>(new Set());
  protected readonly bMfund = signal<ReadonlySet<string>>(new Set());
  protected readonly bCols = signal<ReadonlySet<string>>(new Set());
  /** Columnas en el orden actual de la tabla. */
  protected readonly bListaCols = computed(() => this.columnas().map((c) => DEF.get(c.id)!));
  protected readonly todasCols = computed(() => this.bCols().size === COLUMNAS.length);
  private readonly velo = viewChild<ElementRef<HTMLElement>>('velo');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private movida: HTMLElement | null = null;
  private volver: HTMLElement | null = null;

  protected abrirFiltros(): void {
    this.volver = this.doc.activeElement as HTMLElement | null;
    this.bSegmento.set(this.segmento());
    this.bRiesgos.set(new Set(this.riesgos()));
    this.bMfund.set(new Set(this.mfundFiltro()));
    this.bCols.set(new Set(this.columnas().filter((c) => c.visible).map((c) => c.id)));
    this.panelAbierto.set(true);
    this.doc.body.style.overflow = 'hidden';
    setTimeout(() => this.panel()?.nativeElement.querySelector<HTMLElement>('.mvf-x')?.focus());
  }

  cerrarFiltros(): void {
    if (!this.panelAbierto()) return;
    this.panelAbierto.set(false);
    this.doc.body.style.overflow = '';
    this.volver?.focus();
  }

  protected alternarB(s: WritableSignal<ReadonlySet<string>>, id: string): void {
    s.update((x) => {
      const n = new Set(x);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  protected todasB(on: boolean): void {
    this.bCols.set(new Set(on ? this.idsColumnas : []));
  }

  protected aplicar(): void {
    const marcadas = this.bCols().size ? this.bCols() : new Set<string>(['segmento']);
    this.segmento.set(this.bSegmento());
    this.riesgos.set(new Set(this.bRiesgos()) as ReadonlySet<PerfilRiesgo>);
    this.mfundFiltro.set(new Set(this.bMfund()) as ReadonlySet<OpcionMfund>);
    this.columnas.update((cols) => cols.map((c) => ({ ...c, visible: marcadas.has(c.id) })));
    this.cerrarFiltros();
  }

  protected limpiarFiltros(): void {
    this.segmento.set('Todos');
    this.riesgos.set(new Set());
    this.mfundFiltro.set(new Set());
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

  protected elegirOportunidad(id: IdOportunidad): void {
    this.oportunidad.update((o) => (o === id ? null : id));
  }

  protected alternar(c: ClienteCartera): void {
    this.seleccion.update((s) => {
      const n = new Set(s);
      if (n.has(c.cc)) n.delete(c.cc);
      else n.add(c.cc);
      return n;
    });
  }

  protected alternarTodos(): void {
    const marcar = !this.todosMarcados();
    this.seleccion.update((s) => {
      const n = new Set(s);
      for (const c of this.filas()) {
        if (marcar) n.add(c.cc);
        else n.delete(c.cc);
      }
      return n;
    });
  }

  protected verProductos(c: ClienteCartera, e: Event): void {
    this.volverA = e.currentTarget as HTMLElement;
    this.detalle.set(c);
  }

  protected cerrarProductos(): void {
    this.detalle.set(null);
    this.volverA?.focus();
    this.volverA = null;
  }

  // ----- Móvil: tarjetas y modal con la información del cliente (Figma Portal Clientes 2.0, 55029:25947 / 25805) -----
  protected readonly fichaMovil = signal<{ nombre: string; datos: readonly DatoCliente[] } | null>(null);
  private volverMovil: HTMLElement | null = null;

  protected abrirFichaMovil(c: Fila, e: Event): void {
    this.volverMovil = e.currentTarget as HTMLElement;
    const datos: DatoCliente[] = [{ etiqueta: 'Cédula', valor: 'CC ' + this.cedula(c.cc) }];
    for (const col of this.vistas()) datos.push({ etiqueta: col.titulo, valor: this.valorColumna(c, col.id), ayuda: col.ayuda });
    this.fichaMovil.set({ nombre: c.nombre, datos });
  }

  protected cerrarFichaMovil(): void {
    this.fichaMovil.set(null);
    this.volverMovil?.focus();
    this.volverMovil = null;
  }

  /** Valor de una columna como texto, para la modal de móvil. */
  private valorColumna(c: Fila, id: IdColumna): string {
    const sn = (v: boolean) => (v ? 'Sí' : 'No');
    switch (id) {
      case 'segmento':
        return c.segmento;
      case 'celular':
        return celular(c.celular);
      case 'correo':
        return c.correo;
      case 'nacimiento':
        return `${c.nacio} · ${c.edad} años`;
      case 'genero':
        return c.genero;
      case 'profesion':
        return c.profesion;
      case 'ciudad':
        return c.ciudad;
      case 'pais':
        return c.pais;
      case 'riesgo':
        return c.perfilRiesgo;
      case 'pep':
        return sn(c.pep);
      case 'beneficio':
        return sn(c.beneficioTributario);
      case 'invested':
        return sn(c.investEd);
      case 'semanas':
        return this.miles(c.semanasCotizadas);
      case 'reforma':
        return c.grupoReforma;
      case 'vinculacion':
        return c.vinculo;
      case 'tir':
        return c.tirMfund === undefined ? 'Sin MFund' : c.tir;
      case 'saldo':
        return pesos(c.saldo);
      case 'productos':
        return String(c.productos.length);
      case 'mfund':
        return sn(c.mfund);
      case 'portafolios':
        return c.portafolios.length ? c.portafolios.join(', ') : 'Sin portafolios';
      case 'retiros':
        return c.retirosEnCurso === 0 ? 'No' : c.retirosEnCurso + (c.retirosEnCurso === 1 ? ' retiro' : ' retiros');
    }
  }

  protected limpiarSeleccion(): void {
    this.seleccion.set(new Set());
  }

  /** «52.413.185» */
  protected cedula(cc: string): string {
    return Number(cc).toLocaleString('es-CO').replace(/,/g, '.');
  }

  /** Copia un dato del cliente (cédula y celular sin puntos ni espacios) y lo confirma con un aviso. */
  protected async copiar(texto: string, confirmacion: string): Promise<void> {
    let ok = false;
    try {
      await navigator.clipboard.writeText(texto);
      ok = true;
    } catch {
      ok = copiarConSeleccion(texto);
    }
    this.aviso.mostrar(ok ? confirmacion : 'No pudimos copiar el dato. Selecciónalo y cópialo manualmente.');
  }

  protected pendiente(accion: string): void {
    this.aviso.mostrar(`${accion}: ${AVISO}`);
  }
}
