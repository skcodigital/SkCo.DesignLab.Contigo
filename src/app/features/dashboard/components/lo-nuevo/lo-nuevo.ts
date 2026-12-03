import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  untracked,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { TipoNovedadTag } from '@features/novedades/components/tipo-novedad/tipo-novedad';
import { TEXTOS } from '@features/novedades/constants/textos';
import { EDICION_ACTUAL } from '@features/novedades/data/novedades.mock';
import { Novedad } from '@features/novedades/interfaces/novedad';
import { NovedadesStore } from '@features/novedades/state/novedades.store';
import { numero, primeraSinVer, textoDonde } from '@features/novedades/utils/novedades';

/** Circunferencia del anillo «n/4 vistas» (r = 26). */
const CIRCUNFERENCIA = 2 * Math.PI * 26;

/**
 * Módulo de Inicio «Lo nuevo en Contigo»: la edición semanal con la novedad destacada,
 * las demás de la semana y cuántas ya vio el asesor. Lleva al Centro de novedades.
 */
@Component({
  selector: 'section[nc-lo-nuevo]',
  imports: [RouterLink, TipoNovedadTag],
  templateUrl: './lo-nuevo.html',
  styleUrl: './lo-nuevo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ln', 'aria-labelledby': 'ln-t' },
})
export class LoNuevo {
  private readonly router = inject(Router);
  protected readonly store = inject(NovedadesStore);

  protected readonly edicion = EDICION_ACTUAL;
  protected readonly rutaNovedades = `/${RUTAS.novedades}`;
  protected readonly estado = TEXTOS.estado;
  protected readonly numero = numero;
  protected readonly textoDonde = textoDonde;
  protected readonly circunferencia = CIRCUNFERENCIA;

  protected readonly semana = this.store.deEstaSemana;
  protected readonly total = this.semana.length;

  /** Destacada: la primera sin ver al entrar; luego, la que el asesor toque. */
  protected readonly destacada = linkedSignal<Novedad | undefined>(() =>
    primeraSinVer(this.semana, untracked(this.store.vistas)),
  );
  protected readonly indiceDestacada = computed(() =>
    this.semana.findIndex((n) => n.id === this.destacada()?.id),
  );
  protected readonly otras = computed(() =>
    this.semana.map((n, i) => ({ n, i })).filter(({ n }) => n.id !== this.destacada()?.id),
  );

  protected readonly vistas = this.store.vistasEstaSemana;
  protected readonly vistasAria = computed(() => TEXTOS.vistasAria(this.vistas(), this.total));
  /** Trazo del anillo que falta por llenar. */
  protected readonly restante = computed(() => CIRCUNFERENCIA * (1 - this.vistas() / this.total));
  protected readonly verGuia = (n: Novedad) => TEXTOS.verGuia(n.pasos.length);

  protected probar(n: Novedad): void {
    this.store.marcarVista(n.id);
    void this.router.navigate([n.probar.ruta], { queryParams: n.probar.query });
  }
}
