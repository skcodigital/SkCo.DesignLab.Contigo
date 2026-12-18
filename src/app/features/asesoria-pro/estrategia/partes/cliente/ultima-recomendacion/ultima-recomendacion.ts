import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { PerfilEstrategia, RecomendacionResumen } from '../../../interfaces/estrategia';
import {
  ETIQUETA_RECOMENDACION,
  ultimaRecomendacion,
} from '../../../logica/estrategia/parte-cliente';
import { Etiqueta } from '../../../piezas/etiqueta/etiqueta';

/** La última Recomendación Profesional en una línea; las demás, a un clic (UltimaRecomendacion de Wealth Navigator) */
@Component({
  selector: 'nc-es-ultima-recomendacion',
  imports: [Etiqueta, NgTemplateOutlet],
  template: `
    @if (linea(); as l) {
      <div class="ur">
        <div class="ur-fila">
          <nc-es-etiqueta [tono]="l.conUltima ? 'marca' : 'neutro'">{{ etiqueta }}</nc-es-etiqueta>
          @if (l.conUltima) {
            <span class="ur-texto"
              >{{ l.texto }}<span class="ur-detalle">{{ l.detalle }}</span></span
            >
            @if (ultimaPdf(); as u) {
              <ng-container *ngTemplateOutlet="botonPdf; context: { $implicit: u }" />
            }
          } @else {
            <span class="ur-falta" [class.ur-falta--error]="conError()">{{ l.texto }}</span>
          }
        </div>
        @if (l.verDemas; as ver) {
          <details class="ur-demas">
            <summary class="ur-ver">
              {{ ver }}
              <svg
                class="ur-chev"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <ul class="ur-lista">
              @for (r of l.demas; track r.id) {
                <li>
                  <span class="ur-folio">{{ r.texto }}</span>
                  <span class="ur-der">
                    <span class="ur-estado">{{ r.estado }}</span>
                    @if (pdfDe(r.id); as rp) {
                      <ng-container *ngTemplateOutlet="botonPdf; context: { $implicit: rp }" />
                    }
                  </span>
                </li>
              }
            </ul>
          </details>
        }
      </div>
    } @else {
      <p class="ur-sin">{{ vista().texto }}</p>
    }

    <!--
      PDF de cada Recomendación Profesional finalizada: es el documento que ya existe en Skandia (no lo arma el journey).
      En el laboratorio se muestra sin interacción. En desarrollo: enlazar al PDF de cada Recomendación del historial de
      Recomendaciones Profesionales del cliente (Contigo), y actualizar la lista cada vez que ese historial cambie.
    -->
    <ng-template #botonPdf let-rp>
      <span class="ur-pdf" [title]="'PDF de la Recomendación ' + (rp.folio ?? '') + ': se toma del historial de Recomendaciones Profesionales del cliente'">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></svg>PDF
      </span>
    </ng-template>
  `,
  styles: `
    :host {
      display: block;
      font-family: var(--sk-font-body);
    }
    .ur-sin {
      margin: 0;
      padding: 0 4px;
      font-size: 12px;
      line-height: 16px;
      color: var(--muted-foreground);
    }
    .ur {
      padding: 8px 12px;
      border: 1px solid var(--border);
      border-radius: 20px;
      font-size: 14px;
      line-height: 20px;
    }
    .ur-fila {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .ur-texto {
      color: var(--foreground);
    }
    .ur-detalle,
    .ur-falta {
      color: var(--muted-foreground);
    }
    .ur-falta--error {
      font-size: 12px;
      line-height: 16px;
    }
    .ur-demas {
      margin-top: 4px;
    }
    .ur-ver {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      list-style: none;
      font-size: 12px;
      font-weight: 500;
      line-height: 16px;
      color: var(--primary);
      cursor: pointer;
    }
    .ur-ver::-webkit-details-marker {
      display: none;
    }
    .ur-ver:focus-visible {
      outline: 2px solid var(--ring, #00c73d);
      outline-offset: 2px;
    }
    .ur-chev {
      width: 14px;
      height: 14px;
      transition: transform 0.15s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .ur-demas[open] .ur-chev {
      transform: rotate(180deg);
    }
    .ur-lista {
      margin: 4px 0 0;
      padding: 0;
      list-style: none;
      font-size: 12px;
      line-height: 16px;
    }
    .ur-lista li {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 4px 0;
    }
    .ur-lista li + li {
      border-top: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
    }
    .ur-folio {
      color: var(--muted-foreground);
    }
    .ur-estado {
      color: var(--foreground);
    }
    .ur-der{display:inline-flex;align-items:center;gap:10px}
    .ur-pdf{display:inline-flex;align-items:center;gap:4px;padding:0;border:0;background:none;font:inherit;font-size:12px;font-weight:600;line-height:16px;color:var(--primary);cursor:default}
    .ur-pdf svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UltimaRecomendacion {
  /** El perfil del cliente con sus Recomendaciones Profesionales; null si no llegó */
  readonly perfil = input<PerfilEstrategia | null>(null);

  protected readonly etiqueta = ETIQUETA_RECOMENDACION;
  protected readonly vista = computed(() => ultimaRecomendacion(this.perfil()));
  protected readonly linea = computed(() => {
    const v = this.vista();
    return v.tipo === 'linea' ? v : null;
  });
  /** Solo las finalizadas tienen PDF */
  private readonly finalizada = (r: RecomendacionResumen | null | undefined) => /finalizada/i.test(r?.estado ?? '');
  protected readonly ultimaPdf = computed(() => {
    const u = this.perfil()?.ultima;
    return u?.estado === 'ok' && this.finalizada(u.datos) ? u.datos : null;
  });
  private readonly historial = computed(() => {
    const r = this.perfil()?.recomendaciones;
    return r?.estado === 'ok' ? r.datos : [];
  });
  protected pdfDe(id: string): RecomendacionResumen | null {
    const r = this.historial().find((x) => x.id === id);
    return this.finalizada(r) ? r! : null;
  }
  /** La última no llegó: el texto va más pequeño, como un dato no disponible */
  protected readonly conError = computed(() => this.perfil()?.ultima.estado === 'error');
}
