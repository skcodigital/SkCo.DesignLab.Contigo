import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Tooltip } from '@features/monitor/components/comunes/tooltip/tooltip';
import { TEXTOS_ASISTENTE } from '../../../../constants/textos-asistente';
import type { AlcanceVinculacion } from '../../../../interfaces/recomendacion';
import { AsistenteStore } from '../../../../state/asistente.store';
import {
  ficEnAlcance,
  fvpEnAlcance,
  hayPool,
  otrosEnAlcance,
  sumaDistribucion,
} from '../../../../utils/categorizacion';
import { ficDisponibles, filasFvp } from '../../../../utils/ruta';
import { MENSAJE_SIN_PRODUCTOS } from '../../../../utils/validaciones';
import { RpIconoAsistente } from '../../icono/icono';
import { RpOtrosProductos } from './otros-productos';
import { RpRequisitos } from './requisitos';
import { RpTablaFic } from './tabla-fic';
import { RpTablaFvp } from './tabla-fvp';

/**
 * Paso 5 · Distribución y requisitos: alcance de la vinculación, portafolios del FVP con porcentaje, productos de
 * Fiduciaria por suscripción, productos fuera de catálogo, la clasificación resultante con sus requisitos y lo que
 * falta para emitir el soporte.
 */
@Component({
  selector: 'nc-rp-paso-distribucion',
  imports: [RpIconoAsistente, RpTablaFvp, RpTablaFic, RpOtrosProductos, RpRequisitos, Tooltip],
  templateUrl: './distribucion.html',
  styleUrl: './distribucion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpPasoDistribucion {
  protected readonly estado = inject(AsistenteStore);
  protected readonly textoAlcanceBloqueado = TEXTOS_ASISTENTE.alcanceBloqueado;

  protected readonly filasFvp = computed(() =>
    this.estado.alcance() === 'fic' ? [] : filasFvp(this.estado.esPJ(), this.estado.fastTrack()),
  );
  protected readonly filasFic = computed(() =>
    this.estado.alcance() === 'fvp'
      ? []
      : ficDisponibles(
          this.estado.bloqueada(),
          this.estado.esPJ(),
          this.estado.perfil(),
          this.estado.oferta(),
          this.estado.fastTrack(),
        ),
  );

  private readonly fvpConAlcance = computed(() =>
    fvpEnAlcance(this.estado.alcance(), this.estado.fvp()),
  );
  private readonly otrosConAlcance = computed(() =>
    otrosEnAlcance(this.estado.alcance(), this.estado.otros()),
  );
  protected readonly suma = computed(() =>
    sumaDistribucion(this.fvpConAlcance(), this.otrosConAlcance()),
  );
  protected readonly hayPool = computed(() =>
    hayPool(this.fvpConAlcance(), this.otrosConAlcance()),
  );
  protected readonly ficMarcados = computed(() => {
    const alcance = this.estado.alcance();
    const fic = ficEnAlcance(alcance, this.estado.fic());
    const otros = alcance === 'fvp' ? 0 : this.estado.otrosFic().filter((o) => o.fundName).length;
    return Object.keys(fic).filter((k) => fic[k]).length + otros;
  });

  /** El aviso de «sin productos» ya está junto a las tablas: el resumen no lo repite */
  protected readonly pendientes = computed(() =>
    this.estado.errores().filter((e) => e.mensaje !== MENSAJE_SIN_PRODUCTOS),
  );

  protected cambiarAlcance(alcance: AlcanceVinculacion): void {
    this.estado.cambiarAlcance(alcance);
  }
}
