import { computed, Injectable, signal } from '@angular/core';
import { MODULOS, MODULOS_INICIALES, ModuloId } from '../data/modulos';

const LLAVE = 'nc-dash-modulos';
/** Se marca al cerrar el globo de novedad con la X: ya no vuelve a aparecer en este navegador. */
const LLAVE_NOVEDAD = 'nc-dash-nov-logros';

function novedadCerrada(): boolean {
  try {
    return localStorage.getItem(LLAVE_NOVEDAD) === '1';
  } catch {
    return false;
  }
}

function leer(): readonly ModuloId[] {
  try {
    const crudo = localStorage.getItem(LLAVE);
    if (!crudo) return MODULOS_INICIALES;
    const ids = JSON.parse(crudo) as ModuloId[];
    return Array.isArray(ids) ? ids.filter((id) => MODULOS.some((m) => m.id === id)) : MODULOS_INICIALES;
  } catch {
    return MODULOS_INICIALES;
  }
}

function guardar(ids: readonly ModuloId[]): void {
  try {
    localStorage.setItem(LLAVE, JSON.stringify(ids));
  } catch {
    // Sin almacenamiento la preferencia vive solo en memoria.
  }
}

/**
 * Personalización de la pantalla de inicio: qué módulos ve el asesor y en qué orden (se recuerda en este navegador),
 * la modal «Elegir módulos» y el modo «Organizar pantalla inicial» (borrador que se guarda o se cancela).
 */
@Injectable({ providedIn: 'root' })
export class ModulosStore {
  private readonly _orden = signal<readonly ModuloId[]>(leer());
  readonly orden = this._orden.asReadonly();

  private readonly _eligiendo = signal(false);
  readonly eligiendo = this._eligiendo.asReadonly();
  /** Módulo con el que abre la previsualización de la modal (p. ej. desde el globo de novedad). */
  private readonly _previa = signal<ModuloId | null>(null);
  readonly previa = this._previa.asReadonly();

  /**
   * Globo «Ahora en Contigo: Logros» junto a Personalizar. Con la X se cierra para siempre (se recuerda); al usarlo solo
   * se oculta en esta visita y vuelve al recargar.
   */
  private readonly _novedadLogros = signal(!novedadCerrada());
  readonly novedadLogros = this._novedadLogros.asReadonly();

  /** Al usar el globo: se oculta en esta visita. */
  ocultarNovedadLogros(): void {
    this._novedadLogros.set(false);
  }

  /** La X del globo: no vuelve a aparecer. */
  cerrarNovedadLogros(): void {
    this._novedadLogros.set(false);
    try {
      localStorage.setItem(LLAVE_NOVEDAD, '1');
    } catch {
      // Sin almacenamiento se cierra solo en esta visita.
    }
  }

  /** Modo «Organizar pantalla inicial»: `null` = no se está organizando; si no, el orden en edición. */
  private readonly _borrador = signal<readonly ModuloId[] | null>(null);
  readonly organizando = computed(() => this._borrador() !== null);
  /** Lo que pinta el inicio: el borrador mientras se organiza. */
  readonly visibles = computed(() => this._borrador() ?? this._orden());

  abrirElegir(previa: ModuloId | null = null): void {
    this._previa.set(previa);
    this._borrador.set(null);
    this._eligiendo.set(true);
  }

  cerrarElegir(): void {
    this._eligiendo.set(false);
  }

  /** Aplica la selección de la modal: conserva el orden de los que ya estaban y agrega los nuevos al final. */
  aplicarSeleccion(elegidos: ReadonlySet<ModuloId>): void {
    const actuales = this._orden().filter((id) => elegidos.has(id));
    const nuevos = MODULOS.map((m) => m.id).filter((id) => elegidos.has(id) && !actuales.includes(id));
    this.fijar([...actuales, ...nuevos]);
  }

  organizar(): void {
    this._eligiendo.set(false);
    this._borrador.set([...this._orden()]);
  }

  mover(id: ModuloId, destino: number): void {
    const b = this._borrador();
    if (!b) return;
    const sin = b.filter((x) => x !== id);
    const i = Math.max(0, Math.min(destino, sin.length));
    this._borrador.set([...sin.slice(0, i), id, ...sin.slice(i)]);
  }

  quitar(id: ModuloId): void {
    this._borrador.update((b) => (b ? b.filter((x) => x !== id) : b));
  }

  cancelarOrganizar(): void {
    this._borrador.set(null);
  }

  guardarOrganizar(): void {
    const b = this._borrador();
    if (b) this.fijar(b);
    this._borrador.set(null);
  }

  private fijar(ids: readonly ModuloId[]): void {
    this._orden.set(ids);
    guardar(ids);
  }
}
