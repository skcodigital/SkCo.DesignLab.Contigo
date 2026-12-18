import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { AvisoStore } from '@core/state/aviso.store';
import { ColumnasPanel } from '@features/mis-clientes/components/columnas-panel/columnas-panel';
import { ProductosModal } from '@features/mis-clientes/components/productos-modal/productos-modal';
import { Tooltip } from '@features/monitor/components/comunes/tooltip/tooltip';
import { COLUMNAS, COLUMNAS_POR_DEFECTO, ColumnaVista, IdColumna } from '@features/mis-clientes/data/columnas';
import {
  CLIENTES,
  ClienteCartera,
  IdOportunidad,
  OPORTUNIDADES,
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
import { alternarColumna, mostrarTodas, moverColumna, sanearColumnas } from '@features/mis-clientes/utils/columnas';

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

/** «Mis clientes» · vista tabla: oportunidades, filtros, selección múltiple y la cartera. */
@Component({
  selector: 'nc-tabla-clientes',
  imports: [RouterLink, ProductosModal, ColumnasPanel, Tooltip],
  templateUrl: './tabla-clientes.html',
  styleUrl: './tabla-clientes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:pointerdown)': 'clicFuera($event)' },
})
export class TablaClientes {
  private readonly aviso = inject(AvisoStore);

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
  protected readonly panelColumnas = signal(false);
  protected readonly ocultas = computed(() => this.columnas().filter((c) => !c.visible).length);
  protected readonly vistas = computed(() =>
    this.columnas()
      .filter((c) => c.visible)
      .map((c, i) => {
        const d = DEF.get(c.id)!;
        const clase = [d.alinear ?? '', d.bloque && i > 0 ? 'mc-ini' : '', 'nw'].filter(Boolean).join(' ');
        return { id: c.id, titulo: d.titulo, clase, ayuda: d.ayuda };
      }),
  );
  private readonly btnColumnas = viewChild<ElementRef<HTMLButtonElement>>('btnColumnas');
  private readonly anclaColumnas = viewChild<ElementRef<HTMLElement>>('anclaColumnas');

  protected readonly texto = signal('');
  /** Oportunidad preseleccionada (p. ej. al venir desde «Ver los clientes monoproducto»). */
  readonly oportunidadInicial = input<IdOportunidad | null>(null);
  protected readonly oportunidad = linkedSignal(() => this.oportunidadInicial());
  protected readonly segmento = signal<'Todos' | Segmento>('Todos');
  protected readonly seleccion = signal<ReadonlySet<string>>(new Set());
  /** Cliente cuyos productos se ven en la modal. */
  protected readonly detalle = signal<ClienteCartera | null>(null);
  private volverA: HTMLElement | null = null;

  /** Fecha de referencia para la edad y los cumpleaños (la de hoy). */
  private readonly hoy = new Date();

  protected readonly filas = computed(() =>
    filtrarClientes(CLIENTES, { texto: this.texto(), oportunidad: this.oportunidad(), segmento: this.segmento() }).map(
      (c) => ({
        ...c,
        nacio: fechaCorta(c.nacimiento),
        edad: edad(c.nacimiento, this.hoy),
        cumple: avisoCumple(diasParaCumple(c.nacimiento, this.hoy)),
        mfund: tieneMfund(c),
        vinculo: fechaVinculacion(c),
        tir: porcentaje(c.tirMfund),
        portafolios: portafolios(c),
      }),
    ),
  );
  protected readonly resumen = computed(() => {
    const o = OPORTUNIDADES.find((x) => x.id === this.oportunidad());
    const n = this.filas().length;
    return (o ? `Oportunidad: ${o.tipo} · ` : '') + n + (n === 1 ? ' cliente en esta página' : ' clientes en esta página');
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
  }

  protected alternarColumna(id: IdColumna): void {
    this.columnas.update((c) => alternarColumna(c, id));
  }

  protected moverColumna(id: IdColumna, paso: -1 | 1): void {
    this.columnas.update((c) => moverColumna(c, id, paso));
  }

  protected mostrarTodas(): void {
    this.columnas.update(mostrarTodas);
  }

  protected restablecerColumnas(): void {
    this.columnas.set([...COLUMNAS_POR_DEFECTO]);
  }

  protected cerrarPanel(): void {
    if (!this.panelColumnas()) return;
    this.panelColumnas.set(false);
    this.btnColumnas()?.nativeElement.focus();
  }

  /** Clic fuera del botón y del panel: se cierra. */
  protected clicFuera(e: Event): void {
    if (this.panelColumnas() && !this.anclaColumnas()?.nativeElement.contains(e.target as Node)) this.panelColumnas.set(false);
  }

  /** Cierra el panel cuando el foco sale del botón y del panel (clic afuera o Tab). */
  protected salirPanel(e: FocusEvent): void {
    const ancla = e.currentTarget as HTMLElement;
    const destino = e.relatedTarget as Node | null;
    if (destino && !ancla.contains(destino)) this.panelColumnas.set(false);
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
