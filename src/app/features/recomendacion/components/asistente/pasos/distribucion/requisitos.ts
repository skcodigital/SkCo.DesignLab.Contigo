import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Tooltip } from '@features/monitor/components/comunes/tooltip/tooltip';
import { TEXTOS_ASISTENTE } from '../../../../constants/textos-asistente';
import { CAMPOS_ANALISIS_INTEGRAL } from '../../../../data/textos-legales';
import { AsistenteStore } from '../../../../state/asistente.store';
import { desajustes } from '../../../../utils/categorizacion';
import { enlaceDeRequisito, enlacesDe, requisitosDe } from '../../../../utils/fondos';
import { RpIconoAsistente } from '../../icono/icono';

interface FilaRequisito {
  llave: string;
  producto: string;
  requisito: string;
  url: string | undefined;
  cumplido: boolean;
  /** Portafolio del FVP con la recomendación aceptada: el requisito ya está cubierto */
  fijo: boolean;
}

/**
 * Clasificación resultante de lo seleccionado, los avisos y el análisis integral de los productos complejos
 * (Circular Externa 014 de 2025) y la tabla de requisitos documentales, uno por fila.
 */
@Component({
  selector: 'nc-rp-requisitos',
  imports: [RpIconoAsistente, Tooltip],
  templateUrl: './requisitos.html',
  styleUrl: './requisitos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpRequisitos {
  protected readonly estado = inject(AsistenteStore);
  protected readonly campos = CAMPOS_ANALISIS_INTEGRAL;
  protected readonly verProspecto = TEXTOS_ASISTENTE.requisitos.verProspecto;

  protected readonly desajustes = computed(() =>
    desajustes(this.estado.perfil(), this.estado.analisisIntegral()),
  );

  protected readonly filas = computed<FilaRequisito[]>(() => {
    const bloqueada = this.estado.bloqueada();
    const marcados = this.estado.requisitos();
    const nombres = this.estado.nombresEspecificos();
    return this.estado.seleccionados().flatMap((item) => {
      const enlaces = enlacesDe(item.nombre, nombres[item.nombre]);
      const fijo = item.linea === 'FVP' && bloqueada;
      return requisitosDe(item.linea, item.nombre).map((requisito) => {
        const llave = `${item.nombre}::${requisito}`;
        return {
          llave,
          producto: item.nombre,
          requisito,
          url: enlaceDeRequisito(enlaces, requisito),
          cumplido: !!marcados[llave] || fijo,
          fijo,
        };
      });
    });
  });

  protected cambiarAnalisis(campo: string, valor: string): void {
    this.estado.cambiarAnalisis(campo, valor);
  }

  protected cambiarJustificacion(valor: string): void {
    this.estado.cambiarJustificacion(valor);
  }

  protected marcar(fila: FilaRequisito, marcado: boolean): void {
    this.estado.marcarRequisito(fila.llave, marcado);
  }

  /** El prospecto o reglamento público del producto, en otra pestaña */
  protected abrir(url: string | undefined): void {
    if (url) window.open(url, '_blank', 'noopener,noreferrer');
  }
}
