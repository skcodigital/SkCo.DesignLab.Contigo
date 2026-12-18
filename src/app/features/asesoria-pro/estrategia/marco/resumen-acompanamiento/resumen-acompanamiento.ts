import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { resumenPorPasos } from '../../logica/estrategia/historial-estrategia';
import type { EstadoEstrategia } from '../../state/estrategia.store';
import { TEXTOS } from '../../../constants/textos';
import { deIso, fNumerica } from '../../../utils/formato';

/**
 * El resumen de un acompañamiento de Planeación Pro ya registrado: lo que se eligió en cada paso. Se abre desde el
 * historial; «Ver la conversación completa» abre el journey en solo lectura.
 */
@Component({
  selector: 'nc-resumen-acompanamiento',
  templateUrl: './resumen-acompanamiento.html',
  styleUrl: './resumen-acompanamiento.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'estado() && cerrar.emit()' },
})
export class ResumenAcompanamiento {
  /** La conversación registrada (null: cerrada) */
  readonly estado = input<EstadoEstrategia | null>(null);
  readonly cerrar = output<void>();
  readonly verConversacion = output<void>();

  protected readonly pasos = computed(() => {
    const st = this.estado();
    return st ? resumenPorPasos(st) : [];
  });

  protected readonly subtitulo = computed(() => {
    const st = this.estado();
    if (!st?.registrada) return '';
    const min = st.segundos > 0 ? Math.max(1, Math.round(st.segundos / 60)) : 0;
    const del = st.mision ? TEXTOS.conversacionDel(fNumerica(deIso(st.mision.fecha)), min) : '';
    return `${del} · Registrado el ${fNumerica(deIso(st.registrada.registradaEn))}`;
  });

  protected clicVelo(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cerrar.emit();
  }
}
