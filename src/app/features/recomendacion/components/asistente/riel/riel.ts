import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TEXTOS_ASISTENTE } from '../../../constants/textos-asistente';
import { RpIconoAsistente, type IconoAsistente } from '../icono/icono';

const ICONOS_PASOS: readonly IconoAsistente[] = [
  'tarjeta-id',
  'lista-check',
  'figuras',
  'usuario-corona',
  'senal',
];

/**
 * Riel de progreso del asistente: un nodo por paso visible (actual, completo, con error o bloqueado) unidos por
 * conectores que se llenan cuando el paso queda completo.
 */
@Component({
  selector: 'nc-rp-riel',
  imports: [RpIconoAsistente],
  templateUrl: './riel.html',
  styleUrl: './riel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpRiel {
  readonly visibles = input.required<readonly number[]>();
  readonly actual = input.required<number>();
  readonly incompletos = input.required<ReadonlySet<number>>();
  readonly clicables = input.required<ReadonlySet<number>>();
  /** Se intentó finalizar con pasos incompletos: se marcan en rojo */
  readonly intentoEnviar = input.required<boolean>();

  readonly ir = output<number>();

  protected readonly nombres = TEXTOS_ASISTENTE.pasos;
  protected readonly iconos = ICONOS_PASOS;

  protected conError(paso: number): boolean {
    return this.intentoEnviar() && this.incompletos().has(paso);
  }

  protected hecho(paso: number): boolean {
    return !this.incompletos().has(paso) && this.actual() !== paso;
  }
}
