import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { AvisoStore } from '@core/state/aviso.store';
import { injectMediaQuery } from '@core/utils/media-query';
import { GuiaNovedad } from '@features/novedades/components/guia-novedad/guia-novedad';
import { TipoNovedadTag } from '@features/novedades/components/tipo-novedad/tipo-novedad';
import { TEXTOS } from '@features/novedades/constants/textos';
import { EDICION_ACTUAL, EDICIONES, NOVEDADES } from '@features/novedades/data/novedades.mock';
import { Novedad } from '@features/novedades/interfaces/novedad';
import { NovedadesStore } from '@features/novedades/state/novedades.store';
import {
  agruparNovedades,
  FILTROS,
  FiltroNovedad,
  primeraSinVer,
  textoDonde,
} from '@features/novedades/utils/novedades';

/**
 * Centro de novedades «Lo nuevo en Contigo»: lo que llega cada semana, filtrado por tipo,
 * con la guía de uso de cada novedad. `?id=` abre una novedad.
 */
@Component({
  selector: 'nc-novedades-page',
  imports: [RouterLink, TipoNovedadTag, GuiaNovedad],
  templateUrl: './novedades-page.html',
  styleUrl: './novedades-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NovedadesPage {
  private readonly router = inject(Router);
  private readonly aviso = inject(AvisoStore);
  protected readonly store = inject(NovedadesStore);
  /** Lista y guía en una sola columna: al elegir una novedad se baja a su guía. */
  private readonly unaColumna = injectMediaQuery('(max-width: 900px)');
  private readonly guia = viewChild<string, ElementRef<HTMLElement>>('guia', { read: ElementRef });

  /** `?id=` de la URL. */
  readonly id = input<string>();

  protected readonly rutaInicio = `/${RUTAS.inicio}`;
  protected readonly edicion = EDICION_ACTUAL;
  protected readonly filtros = FILTROS;
  protected readonly estado = TEXTOS.estado;
  protected readonly textoDonde = textoDonde;

  protected readonly filtro = signal<FiltroNovedad>('Todas');
  protected readonly grupos = computed(() => agruparNovedades(NOVEDADES, EDICIONES, this.filtro()));
  protected readonly vacio = computed(() => TEXTOS.vacio(this.filtro()));

  /** La de `?id=`; sin id, la primera sin ver (sin seguir los cambios de «vistas», para no saltar al marcarla). */
  protected readonly seleccion = linkedSignal<Novedad | undefined>(
    () =>
      NOVEDADES.find((n) => n.id === this.id()) ??
      primeraSinVer(this.store.deEstaSemana, untracked(this.store.vistas)),
  );

  protected elegir(n: Novedad): void {
    this.seleccion.set(n);
    void this.router.navigate([], { queryParams: { id: n.id }, replaceUrl: true });
    if (this.unaColumna()) {
      requestAnimationFrame(() => {
        const el = this.guia()?.nativeElement;
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
      });
    }
  }

  protected marcarVista(n: Novedad): void {
    if (this.store.vistas().has(n.id)) return;
    this.store.marcarVista(n.id);
    this.aviso.mostrar(TEXTOS.avisos.marcada);
  }

  protected probar(n: Novedad): void {
    this.store.marcarVista(n.id);
    void this.router.navigate([n.probar.ruta], { queryParams: n.probar.query });
  }

  protected util(si: boolean): void {
    this.aviso.mostrar(si ? TEXTOS.avisos.utilSi : TEXTOS.avisos.utilNo);
  }
}
