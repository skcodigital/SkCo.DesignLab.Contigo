import { ChangeDetectionStrategy, Component, computed, effect, inject, untracked } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { MQ_MOBILE } from '@core/constants/breakpoints';
import { RUTAS } from '@core/constants/rutas';
import { injectMediaQuery } from '@core/utils/media-query';
import { Bell } from '../bell/bell';
import { ASESOR, PIE_MENU, RUTAS_MENU, SeccionMenu, SUBMENUS } from '../data/menu';
import { IaSwitch } from '../ia-switch/ia-switch';
import { NavStore } from '../nav.store';

/**
 * Menú lateral (riel de 112px) con su drawer de submenús en escritorio y, en móvil, menú a todo el ancho
 * con los submenús en acordeón, los asistentes de IA, la campana y el pie.
 */
@Component({
  selector: 'nc-sidebar',
  imports: [RouterLink, IaSwitch, Bell],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'nav.cerrarTodo()' },
})
export class Sidebar {
  protected readonly nav = inject(NavStore);
  private readonly router = inject(Router);

  protected readonly movil = injectMediaQuery(MQ_MOBILE);
  protected readonly submenus = SUBMENUS;
  protected readonly rutasMenu = RUTAS_MENU;
  protected readonly pie = PIE_MENU;
  protected readonly asesor = ASESOR;
  protected readonly rutaInicio = `/${RUTAS.inicio}`;
  protected readonly rutaMonitor = `/${RUTAS.monitor}`;
  /** Vistas del menú Comercial (Simuladores, Herramientas): se marca Comercial en lugar de Inicio. */
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );
  protected readonly rutaMisClientes = `/${RUTAS.misClientes}`;
  protected readonly enComercial = computed(() =>
    [RUTAS.simuladores, RUTAS.herramientas].some((r) => this.url().startsWith(`/${r}`)),
  );
  /** Vistas del menú Afiliaciones (Vinculaciones Digitales): se marca Afiliaciones en lugar de Inicio. */
  protected readonly enAfiliaciones = computed(() => this.url().startsWith(`/${RUTAS.vinculaciones}`));
  /** Vistas del menú Operativo (Herramientas): se marca Operativo en lugar de Inicio. */
  protected readonly enOperativo = computed(() => this.url().startsWith(`/${RUTAS.herramientasOperativo}`));
  protected readonly enMisClientes = computed(() => this.url().startsWith(this.rutaMisClientes));
  /** Inicio se marca salvo cuando la vista pertenece a otro ítem del menú. */
  protected readonly enInicio = computed(
    () => !this.enComercial() && !this.enAfiliaciones() && !this.enOperativo() && !this.enMisClientes(),
  );
  /** Página de Inicio (dashboard): solo ahí aparece el globo «Ahora en Contigo». */
  protected readonly enPaginaInicio = computed(() => this.url().split(/[?#]/)[0] === `/${RUTAS.inicio}`);

  constructor() {
    // Al pasar a escritorio se cierra el menú móvil (y viceversa con el drawer).
    effect(() => {
      this.movil();
      untracked(() => this.nav.cerrarTodo());
    });
  }

  /** Hamburguesa: en escritorio abre/cierra el drawer (Afiliaciones por defecto); en móvil cierra el menú. */
  protected burger(): void {
    if (this.movil()) {
      this.nav.cerrarTodo();
      return;
    }
    if (this.nav.drawerAbierto()) this.nav.cerrarDrawer();
    else this.nav.alternarSeccion('f-afil');
  }

  protected submenu(id: SeccionMenu): void {
    if (this.movil()) this.nav.alternarSubMovil(id);
    else this.nav.alternarSeccion(id);
  }

  protected abierto(id: SeccionMenu): boolean {
    return this.movil() ? this.nav.subMovil() === id : this.nav.seccion() === id;
  }

  /** Ruta de un enlace del submenú: la propia de la sección o la general; sin ruta no navega. */
  protected ruta(id: SeccionMenu, enlace: string): string | undefined {
    return this.submenus[id].rutas?.[enlace] ?? this.rutasMenu[enlace];
  }

  protected cerrarSesion(e: Event): void {
    e.preventDefault();
    void this.router.navigate(['/', RUTAS.login]);
  }
}
