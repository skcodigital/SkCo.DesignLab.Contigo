import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';

/** Los dígitos de un texto, sin ceros a la izquierda y con un tope de 15 (billones de pesos) */
export const soloDigitos = (s: string) => s.replace(/\D/g, '').replace(/^0+/, '').slice(0, 15);

/** «150000000» → «150.000.000» */
export const conMiles = (digitos: string) => digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Dónde queda el cursor en el texto con miles para que tenga `n` dígitos a su izquierda */
export function posicionConMiles(conPuntos: string, n: number): number {
  if (n <= 0) return 0;
  let vistos = 0;
  for (let i = 0; i < conPuntos.length; i++) {
    if (/\d/.test(conPuntos[i]!)) vistos++;
    if (vistos === n) return i + 1;
  }
  return conPuntos.length;
}

/**
 * Campo de pesos con el separador de miles mientras se escribe («150.000.000»; CampoPesos de Wealth Navigator). Guarda
 * solo los dígitos en `valor`; el cursor se queda donde estaba aunque cambien los puntos. Acepta pegar «$150.000.000».
 */
@Component({
  selector: 'nc-es-campo-pesos',
  template: `
    <input
      class="es-pesos"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      [value]="mostrado()"
      [placeholder]="placeholder()"
      [disabled]="deshabilitado()"
      [attr.aria-label]="etiqueta()"
      (input)="escribir($event)"
    />
  `,
  styles: `
    :host {
      display: block;
      margin-top: 4px;
    }
    .es-pesos {
      display: flex;
      width: 100%;
      height: 40px;
      padding: 8px 12px;
      border: 1px solid var(--input);
      border-radius: 12px;
      background: var(--muted);
      font-family: var(--sk-font-body);
      font-size: 16px;
      line-height: 24px;
      color: inherit;
      outline: none;
    }
    .es-pesos::placeholder {
      color: var(--muted-foreground);
    }
    .es-pesos:focus-visible {
      box-shadow:
        0 0 0 2px var(--background, #2b2b2b),
        0 0 0 4px var(--ring, #00c73d);
    }
    .es-pesos:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }
    @media (min-width: 768px) {
      .es-pesos {
        font-size: 14px;
        line-height: 20px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampoPesos {
  /** Solo dígitos («150000000»); vacío sin monto */
  readonly valor = model('');
  readonly placeholder = input('');
  readonly etiqueta = input<string | null>(null);
  readonly deshabilitado = input(false);

  protected readonly mostrado = computed(() => conMiles(soloDigitos(this.valor())));

  protected escribir(e: Event): void {
    const el = e.target as HTMLInputElement;
    const crudo = el.value;
    const antes = crudo.slice(0, el.selectionStart ?? crudo.length);
    // Los dígitos a la izquierda del cursor (sin los ceros que se quitan al principio)
    const todos = crudo.replace(/\D/g, '');
    const ceros = todos.length - todos.replace(/^0+/, '').length;
    const cursor = Math.max(0, antes.replace(/\D/g, '').length - ceros);
    const digitos = soloDigitos(crudo);
    const texto = conMiles(digitos);
    el.value = texto;
    if (document.activeElement === el) {
      const p = posicionConMiles(texto, cursor);
      el.setSelectionRange(p, p);
    }
    this.valor.set(digitos);
  }
}
