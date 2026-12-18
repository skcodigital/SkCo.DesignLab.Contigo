import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TEXTOS } from '../../constants/textos';

/** Estado vacío: ilustración, «Sin notificaciones pendientes» y el aviso. */
@Component({
  selector: 'nc-notif-vacio',
  template: `
    <svg class="nv-ilu" width="180" height="112" viewBox="0 0 180 112" fill="none" aria-hidden="true">
      <rect x="20" y="6" width="34" height="12" rx="2" fill="#EEF0F3" />
      <rect x="144" y="40" width="30" height="12" rx="2" fill="#EEF0F3" />
      <rect x="48" y="14" width="104" height="80" rx="6" fill="#fff" stroke="#D6DAE0" stroke-width="2" />
      <rect x="48" y="14" width="104" height="10" rx="4" fill="#6B7590" />
      <path d="M84 52a10 10 0 0 1 20 0v10l4 4H80l4-4z" fill="#E6F9EC" stroke="#00C73D" stroke-width="2" stroke-linejoin="round" />
      <path d="M91 70h6" stroke="#00C73D" stroke-width="2" stroke-linecap="round" />
      <circle cx="122" cy="40" r="7" stroke="#323232" stroke-width="2" />
      <path d="M127 45l6 6" stroke="#323232" stroke-width="2.4" stroke-linecap="round" />
      <path d="M62 40h10M62 46h6M128 70h10M128 76h6" stroke="#E0A21F" stroke-width="2" stroke-linecap="round" opacity=".6" />
      <circle cx="160" cy="92" r="8" fill="#BFF0CC" />
      <path d="M156 100h8v8h-8z" fill="#E6F9EC" />
    </svg>
    <p class="nv-t">{{ textos.titulo }}</p>
    <p class="nv-d">{{ texto() ?? textos.texto }}</p>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      padding: 16px 8px;
      text-align: center;
    }
    .nv-ilu {
      max-width: 100%;
      height: auto;
    }
    .nv-t {
      margin: 8px 0 0;
      font-family: var(--sk-font-heading);
      font-size: 18px;
      line-height: 26px;
      font-weight: 700;
      color: var(--sk-color-text);
    }
    .nv-d {
      margin: 0;
      max-width: 520px;
      font-family: var(--sk-font-body);
      font-size: 14px;
      line-height: 22px;
      color: var(--sk-color-text);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotifVacio {
  /** Otro texto (p. ej. sin resultados de búsqueda) */
  readonly texto = input<string>();
  protected readonly textos = TEXTOS.vacio;
}
