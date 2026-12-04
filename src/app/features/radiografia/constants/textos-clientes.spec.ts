import { describe, expect, it } from 'vitest';
import { alertaEvolucion } from '@features/radiografia/constants/textos-clientes';
import { AMBITOS } from '@features/radiografia/data/clientes.mock';

const texto = (partes: readonly { t: string }[]) => partes.map((p) => p.t).join('');

describe('Alerta de Evolución de clientes', () => {
  it('usa el nombre del selector y las cifras de Skandia', () => {
    expect(texto(alertaEvolucion('skandia', AMBITOS.skandia))).toBe(
      'En 2026, Skandia ganó 12 clientes y perdió 11. El neto se desacelera: +13 en 2024, +7 en 2025 y +1 en 2026.',
    );
  });

  it('usa el nombre del selector y las cifras de Agencia Norte', () => {
    expect(texto(alertaEvolucion('agencia', AMBITOS.agencia))).toBe(
      'En 2026, Agencia Norte ganó 2 clientes y perdió 3. El neto se desacelera: +5 en 2024, +3 en 2025 y −1 en 2026.',
    );
  });

  it('no dice «se desacelera» si el neto no cae año a año, y usa singular con 1 cliente', () => {
    const d = { ...AMBITOS.agencia, evol: [
      { anio: '2024', nuevos: 3, perdidos: 2 },
      { anio: '2025', nuevos: 5, perdidos: 1 },
      { anio: '2026*', nuevos: 1, perdidos: 0 },
    ] };
    expect(texto(alertaEvolucion('agencia', d))).toBe('En 2026, Agencia Norte ganó 1 cliente y perdió 0. El neto: +1 en 2024, +4 en 2025 y +1 en 2026.');
  });
});
