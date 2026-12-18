import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Router } from '@angular/router';
import { AvisoStore } from '@core/state/aviso.store';
import { DIRECTORIO, MAX_VISIBLES, ResultadoBusqueda, TipoResultado } from '../data/busqueda';
import { coincide, relevancia, resaltar, TrozosResaltado } from '../utils/busqueda';
import { BusquedaStore } from './busqueda.store';

interface ResultadoVisible extends ResultadoBusqueda {
  trozos: TrozosResaltado;
}

type Filtro = 'todos' | 'equipo';
/** Qué busca el asesor: lo indica antes de escribir (chip «Cliente:» / «Caso:»). */
type TipoBusqueda = 'cliente' | 'caso';

/** Avisos al elegir algo que aún no tiene pantalla en el laboratorio. */
const AVISO_CLIENTE = 'En el laboratorio solo está la ficha de Óscar Camilo Hernández Ramírez.';
const AVISO_CASO = 'Los casos aún no están en el laboratorio.';

/**
 * Buscador global del header (estilos del buscador de Casosia). El asesor indica primero si busca cliente o caso
 * (chip en el campo). Vacío: qué se puede buscar y los recientes. Al escribir: predictivo en tiempo real (clientes, empresas y casos), con filtro «Todos / De tu equipo»,
 * los primeros 6 y «Ver todos los resultados». Lo elegido pasa a los recientes.
 */
@Component({
  selector: 'nc-search-box',
  imports: [NgTemplateOutlet],
  templateUrl: './search-box.html',
  styleUrl: './search-box.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchBox {
  private readonly router = inject(Router);
  private readonly aviso = inject(AvisoStore);
  private readonly store = inject(BusquedaStore);

  protected readonly Tipo = TipoResultado;
  protected readonly consulta = signal('');
  /** Cerrado explícito (Escape o elegir un resultado); se reabre al enfocar o escribir. */
  protected readonly cerrado = signal(false);
  protected readonly tipo = signal<TipoBusqueda | null>(null);
  protected readonly filtro = signal<Filtro>('todos');
  protected readonly placeholder = computed(() => {
    const t = this.tipo();
    if (t === 'cliente') return 'Nombre, ID, celular, correo o contrato';
    if (t === 'caso') return 'Número de caso';
    return 'Elige Cliente o Caso para buscar...';
  });
  protected readonly etiqueta = computed(() => {
    const t = this.tipo();
    return t === 'caso' ? 'Buscar caso' : t === 'cliente' ? 'Buscar cliente' : 'Buscar cliente o caso';
  });
  protected readonly verTodos = signal(false);
  protected readonly hayConsulta = computed(() => this.consulta().trim() !== '');

  /** Recientes (del tipo elegido, si ya se eligió). */
  protected readonly recientes = computed<ResultadoVisible[]>(() =>
    this.store.recientes().filter((r) => this.delTipo(r)).map((r) => this.visible(r, '')),
  );

  /** Todas las coincidencias, por relevancia y con el filtro aplicado. */
  private readonly coincidencias = computed<ResultadoVisible[]>(() => {
    const q = this.consulta().trim();
    if (!q) return [];
    const equipo = this.filtro() === 'equipo';
    return DIRECTORIO.filter((r) => this.delTipo(r) && coincide(r, q) && (!equipo || r.deTuEquipo))
      .map((r, i) => ({ r, i, rel: relevancia(r, q) }))
      .sort((a, b) => a.rel - b.rel || a.i - b.i)
      .map(({ r }) => this.visible(r, q));
  });
  protected readonly total = computed(() => this.coincidencias().length);
  protected readonly resultados = computed(() =>
    this.verTodos() ? this.coincidencias() : this.coincidencias().slice(0, MAX_VISIBLES),
  );
  protected readonly hayMas = computed(() => !this.verTodos() && this.total() > MAX_VISIBLES);
  /** «9 resultados · se muestran 6: escribe más para refinar» */
  protected readonly conteo = computed(() => {
    const n = this.total();
    const [uno, varios] = this.tipo() === 'caso' ? ['caso', 'casos'] : ['cliente', 'clientes'];
    const base = n === 1 ? `1 ${uno}` : `${n} ${varios}`;
    return this.hayMas() ? `${base} · se muestran ${MAX_VISIBLES}: escribe más para refinar` : base;
  });

  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly opciones = viewChildren<ElementRef<HTMLButtonElement>>('opcion');

  /** Cliente incluye las empresas; caso, solo los casos. Sin tipo elegido, todo (recientes). */
  private delTipo(r: ResultadoBusqueda): boolean {
    const t = this.tipo();
    if (!t) return true;
    return t === 'caso' ? r.tipo === TipoResultado.Caso : r.tipo !== TipoResultado.Caso;
  }

  /** Elige qué buscar: aparece la chip y el foco vuelve al campo (conserva lo ya escrito). */
  protected elegirTipo(t: TipoBusqueda, e: Event): void {
    e.preventDefault();
    e.stopPropagation();
    this.tipo.set(t);
    this.verTodos.set(false);
    this.cerrado.set(false);
    this.input().nativeElement.focus();
  }

  private visible(r: ResultadoBusqueda, q: string): ResultadoVisible {
    return { ...r, trozos: resaltar(r.titulo, q) };
  }

  protected escribir(e: Event): void {
    this.consulta.set((e.target as HTMLInputElement).value);
    this.verTodos.set(false);
    this.cerrado.set(false);
  }

  /** La × de la chip quita el tipo (conserva lo escrito) y vuelve a preguntar qué se busca. */
  protected quitarTipo(e: Event): void {
    e.preventDefault();
    e.stopPropagation();
    this.tipo.set(null);
    this.verTodos.set(false);
    this.cerrado.set(false);
    this.input().nativeElement.focus();
  }

  /** La × borra lo escrito; con el campo ya vacío, quita la chip. */
  protected limpiar(e: Event): void {
    e.preventDefault();
    e.stopPropagation();
    if (this.consulta() === '') this.tipo.set(null);
    this.consulta.set('');
    this.verTodos.set(false);
    this.cerrado.set(false);
    this.input().nativeElement.focus();
  }

  protected filtrar(f: Filtro, e: Event): void {
    e.preventDefault();
    e.stopPropagation();
    this.filtro.set(f);
    this.verTodos.set(false);
  }

  protected mostrarTodos(e: Event): void {
    e.preventDefault();
    e.stopPropagation();
    this.verTodos.set(true);
  }

  protected elegir(r: ResultadoBusqueda, e: Event): void {
    e.preventDefault();
    e.stopPropagation();
    this.store.recordar(r.id);
    this.consulta.set('');
    this.tipo.set(null);
    this.verTodos.set(false);
    this.cerrado.set(true);
    (e.currentTarget as HTMLElement).blur();
    this.input().nativeElement.blur();
    if (r.ruta) void this.router.navigateByUrl(r.ruta);
    else this.aviso.mostrar(r.tipo === TipoResultado.Caso ? AVISO_CASO : AVISO_CLIENTE);
  }

  /** Clic en el desplegable fuera de un botón: no roba el foco ni reenfoca el input del label. */
  protected noRobarFoco(e: MouseEvent): void {
    if (!(e.target as HTMLElement).closest('button')) e.preventDefault();
  }

  protected teclado(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      this.cerrado.set(true);
      this.input().nativeElement.focus();
      return;
    }
    const enCampo = document.activeElement === this.input().nativeElement;
    if (e.key === 'Backspace' && enCampo && this.consulta() === '' && this.tipo()) {
      this.tipo.set(null);
      return;
    }
    if (e.key === 'Enter' && enCampo) {
      // Enter en el campo abre el primer resultado
      const primero = this.opciones()[0]?.nativeElement;
      if (primero) {
        e.preventDefault();
        primero.click();
      }
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const vis = this.opciones().map((o) => o.nativeElement);
    if (!vis.length) return;
    e.preventDefault();
    const i = vis.indexOf(document.activeElement as HTMLButtonElement);
    const j = e.key === 'ArrowDown' ? (i < 0 ? 0 : Math.min(i + 1, vis.length - 1)) : i <= 0 ? -1 : i - 1;
    (j < 0 ? this.input().nativeElement : vis[j]).focus();
  }
}
