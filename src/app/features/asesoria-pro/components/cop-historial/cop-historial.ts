import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TEXTOS, TONO_HISTORIAL } from '../../constants/textos';
import { Conversacion } from '../../interfaces/conversacion';
import { estadoDe } from '../../state/conversaciones.store';
import { agendada } from '../../utils/agenda';
import { deIso, fNumerica, horaTxt } from '../../utils/formato';

/** Una fila del historial de otro journey */
export interface FilaHistorial {
  id: number;
  titulo: string;
  detalle: string;
  estado: string;
  tono: 'abierto' | 'seguimiento' | 'completado';
  /** Cerrada y sin encuesta respondida: ofrece «Calificar experiencia» */
  calificar?: boolean;
  /** Con cierre registrado: lo que se eligió en el acompañamiento */
  resumen?: readonly { etiqueta: string; valor: string }[];
}

/** Historial de conversaciones de la ficha (clicable: la conversación se abre, en solo lectura si ya se cerró). */
@Component({
  selector: 'nc-cop-historial',
  template: `
    <div class="cop-hist-lista">
      @for (o of otras(); track o.id) {
        <div class="cop-hist">
          <button type="button" class="cop-hist-abrir" (click)="abrirOtra.emit(o.id)">
            <div><span class="jy-t">{{ o.titulo }}</span><span class="jy-d">{{ o.detalle }}</span></div>
            <span class="cop-estado" [class]="'cop-estado cop-estado--' + o.tono">{{ o.estado }}</span>
          </button>
          @if (o.resumen?.length) {
            <details class="cop-hist-res">
              <summary>Ver resumen del cierre<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></summary>
              <dl>
                @for (d of o.resumen; track d.etiqueta) {
                  <div><dt>{{ d.etiqueta }}</dt><dd>{{ d.valor }}</dd></div>
                }
              </dl>
            </details>
          }
          @if (o.calificar) {
            <div class="cop-hist-pie">
              <button type="button" class="cop-hist-cal" aria-haspopup="dialog" (click)="calificarOtra.emit(o.id)">Calificar experiencia</button>
            </div>
          }
        </div>
      }
      @for (f of filas(); track f.id) {
        <div class="cop-hist">
          <button type="button" class="cop-hist-abrir" (click)="abrir.emit(f.id)">
            <div><span class="jy-t">{{ titulo }}</span><span class="jy-d">{{ f.detalle }}</span></div>
            <span class="cop-estado" [class]="'cop-estado cop-estado--' + f.tono">{{ f.estado }}</span>
          </button>
          @if (f.reunion || f.calificar) {
            <div class="cop-hist-pie">
              @if (f.reunion) {
                <span class="cop-hist-reu">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
                  Próxima reunión: <b>{{ f.reunion }}</b>
                </span>
              }
              @if (f.calificar) {
                <button type="button" class="cop-hist-cal" aria-haspopup="dialog" (click)="calificar.emit(f.id)">Calificar experiencia</button>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styleUrl: './cop-historial.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CopHistorial {
  readonly conversaciones = input.required<readonly Conversacion[]>();
  /** Conversaciones con cierre y sin encuesta respondida. */
  readonly sinCalificar = input<ReadonlySet<number>>(new Set());
  /** Conversaciones de otros journeys (p. ej. los del laboratorio), ya armadas; van primero */
  readonly otras = input<readonly FilaHistorial[]>([]);
  readonly abrir = output<number>();
  readonly abrirOtra = output<number>();
  readonly calificar = output<number>();
  readonly calificarOtra = output<number>();

  protected readonly titulo = TEXTOS.tituloJourney;
  protected readonly filas = computed(() =>
    this.conversaciones().map((cv) => {
      const [estado, tono] = TONO_HISTORIAL[estadoDe(cv)];
      const min = cv.st.segundos > 0 ? Math.max(1, Math.round(cv.st.segundos / 60)) : 0;
      const a = cv.st.agenda;
      return {
        id: cv.id,
        estado,
        tono,
        detalle: TEXTOS.conversacionDel(fNumerica(cv.creada), min),
        reunion: agendada(a) ? fNumerica(deIso(a.fecha)) + ' a las ' + horaTxt(a.hora) : null,
        calificar: this.sinCalificar().has(cv.id),
      };
    }),
  );
}
