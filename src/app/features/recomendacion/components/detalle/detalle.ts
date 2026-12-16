import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RolRpStore } from '../../state/rol-rp.store';
import { Tooltip } from '@features/monitor/components/comunes/tooltip/tooltip';
import type { RecomendacionRp, VistaRecomendacion } from '../../interfaces/recomendacion';
import { datosDetalle } from '../../utils/detalle-datos';
import { RpIcono } from '../comunes/icono/icono';
import { RpDistribucion } from './distribucion/distribucion';

/**
 * Detalle de la recomendación seleccionada (`.details-box`): nombre del futuro cliente (solo desde el menú), acciones
 * (ver; editar y eliminar solo en borrador), folio, datos, «Distribución de la inversión» y la caja «Recomendación
 * profesional» con Descargar, WhatsApp (próximamente) y Enviar por correo (deshabilitados en borrador).
 */
@Component({
  selector: 'nc-rp-detalle',
  imports: [RpIcono, RpDistribucion, Tooltip],
  templateUrl: './detalle.html',
  styleUrl: './detalle.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpDetalle {
  readonly recomendacion = input.required<RecomendacionRp>();
  readonly vista = input.required<VistaRecomendacion>();
  readonly descargando = input(false);
  readonly enviando = input(false);

  readonly ver = output<void>();
  readonly editar = output<void>();
  readonly eliminar = output<void>();
  readonly descargar = output<void>();
  readonly enviar = output<void>();

  /** Pendiente de aprobación: muestra el CTA «Revisar y aprobar». */
  private readonly rol = inject(RolRpStore);
  /** La operativa (solo en la ficha) ve las pendientes, pero no las aprueba */
  protected readonly operativa = computed(() => this.vista() === 'cliente' && this.rol.rol() === 'operativa');
  protected readonly pendiente = computed(() => this.recomendacion().estado === 'PendienteAprobacion');
  /** En el menú, una de cliente existente (creada en la ficha): se consulta o se aprueba, pero no se edita aquí */
  protected readonly deFicha = computed(() => this.vista() === 'asesor' && this.recomendacion().clienteSkandia);

  protected readonly datos = computed(() => datosDetalle(this.recomendacion()));
}
