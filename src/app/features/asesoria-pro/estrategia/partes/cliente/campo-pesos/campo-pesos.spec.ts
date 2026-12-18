import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CampoPesos, conMiles, posicionConMiles, soloDigitos } from './campo-pesos';

@Component({
  imports: [CampoPesos],
  template: `<nc-es-campo-pesos [(valor)]="v" etiqueta="Monto" /><output>{{ v() }}</output>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Probar {
  readonly v = signal('');
}

describe('campo de pesos con separador de miles', () => {
  const pintar = () => {
    const f = TestBed.createComponent(Probar);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const campo = el.querySelector<HTMLInputElement>('input[aria-label="Monto"]')!;
    const escribir = (valor: string) => {
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
      f.detectChanges();
    };
    return { campo, escribir, digitos: () => el.querySelector('output')?.textContent };
  };

  it('muestra los puntos de miles y guarda solo los dígitos', () => {
    const { campo, escribir, digitos } = pintar();
    escribir('150000000');
    expect(campo.value).toBe('150.000.000');
    expect(digitos()).toBe('150000000');
    // Al seguir escribiendo, los puntos se acomodan
    escribir('150.000.0005');
    expect(campo.value).toBe('1.500.000.005');
  });

  it('acepta pegar una cifra con signo y puntos; sin ceros a la izquierda ni letras', () => {
    const { campo, escribir } = pintar();
    escribir('$250.000.000');
    expect(campo.value).toBe('250.000.000');
    escribir('00a12');
    expect(campo.value).toBe('12');
    expect(campo.inputMode).toBe('numeric');
  });

  it('las funciones: dígitos, miles y dónde queda el cursor', () => {
    expect(soloDigitos('$ 1.234.567')).toBe('1234567');
    expect(conMiles('1234567')).toBe('1.234.567');
    expect(conMiles('999')).toBe('999');
    expect(conMiles('')).toBe('');
    // Con 4 dígitos a la izquierda en «1.234.567», el cursor va después del 4
    expect(posicionConMiles('1.234.567', 4)).toBe(5);
    expect(posicionConMiles('1.234.567', 0)).toBe(0);
    expect(posicionConMiles('1.234.567', 7)).toBe(9);
  });
});
