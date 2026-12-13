import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icono } from '../../../../components/icono/icono';
import { alertaPerfil, AVISO_SIMULACION } from '../../../logica/estrategia/comparacion';
import type { VentanaHistorico } from '../../../logica/estrategia/historico';
import type { LecturaPerfil } from '../../../logica/estrategia/perfil-volatilidad';

const ESTILOS = `
  :host{display:block}
  .av{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border:1px solid;border-radius:20px;font-size:12px;line-height:16px;color:var(--foreground)}
  .av svg{flex:none;width:16px;height:16px;margin-top:2px}
  .av p{margin:0}
  .av b{font-weight:600}
  .av-sim{border-color:color-mix(in srgb,var(--destructive) 60%,transparent);background:color-mix(in srgb,var(--destructive) 10%,transparent)}
  .av-sim svg{color:var(--destructive)}
  .av-sim p+p{margin-top:2px}
  .av-perfil{border-color:color-mix(in srgb,var(--warning) 60%,transparent);background:color-mix(in srgb,var(--warning) 10%,transparent)}
  .av-perfil svg{color:var(--warning)}
`;

/**
 * El aviso de arriba de la comparación, en rojo como se acordó con el asesor (AvisoSimulacion de Wealth Navigator): es
 * una simulación con datos pasados para la conversación, no una recomendación ni una orden.
 */
@Component({
  selector: 'nc-es-aviso-simulacion',
  template: `
    <div class="av av-sim" role="note">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path
          d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
        />
        <path d="M12 8v4" />
        <path d="M12 16h.01" />
      </svg>
      <div>
        <p>
          <b>{{ aviso.titulo }}</b>
        </p>
        <p>{{ aviso.texto }}</p>
      </div>
    </div>
  `,
  styles: ESTILOS,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvisoSimulacion {
  protected readonly aviso = AVISO_SIMULACION;
}

/**
 * La alerta por perfil arriba de todo, para que se vea al plantear la estrategia (AlertaPerfil de Wealth Navigator):
 * solo si la distribución no corresponde al perfil del cliente.
 */
@Component({
  selector: 'nc-es-alerta-perfil',
  imports: [Icono],
  template: `
    @if (alerta(); as a) {
      <div class="av av-perfil" role="alert">
        <svg ncIcono="alerta"></svg>
        <p>
          <b>{{ a.titulo }}</b> {{ a.texto }}
        </p>
      </div>
    }
  `,
  // Sin alerta no deja hueco en la columna del resultado
  styles: [ESTILOS, ':host{display:contents}'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertaPerfil {
  readonly lectura = input.required<LecturaPerfil>();
  readonly volatilidad = input.required<number | null>();
  readonly ventana = input.required<VentanaHistorico>();

  protected readonly alerta = computed(() =>
    alertaPerfil(this.lectura(), this.volatilidad(), this.ventana()),
  );
}
