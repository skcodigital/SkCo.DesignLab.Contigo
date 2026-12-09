// Cálculos del simulador de Libertad Financiera (etapa de ahorro y etapa de retiro).

/** Tasa mensual equivalente a una tasa efectiva anual (en %). */
export function tasaMensualEa(tasaEa: number): number {
  return Math.pow(1 + tasaEa / 100, 1 / 12) - 1;
}

export interface Acumulacion {
  /** Saldo al final de la etapa de ahorro */
  readonly saldo: number;
  readonly inicial: number;
  /** Suma de los aportes mensuales */
  readonly aportes: number;
  readonly rendimientos: number;
}

/**
 * Etapa de ahorro: la inversión inicial y los aportes de fin de mes crecen a la tasa del perfil. Desde el segundo año
 * el aporte mensual sube el incremento anual.
 */
export function acumular(inicial: number, aporte: number, incremento: number, anios: number, tasaEa: number): Acumulacion {
  const r = tasaMensualEa(tasaEa);
  let saldo = inicial;
  let aportes = 0;
  for (let a = 0; a < anios; a++) {
    const cuota = aporte * Math.pow(1 + incremento / 100, a);
    for (let m = 0; m < 12; m++) {
      saldo = saldo * (1 + r) + cuota;
      aportes += cuota;
    }
  }
  return { saldo, inicial, aportes, rendimientos: saldo - inicial - aportes };
}

/**
 * Etapa de retiro: renta mensual constante que agota el saldo en el plazo, mientras lo que queda sigue rentando.
 * Con 0 años la renta es todo el monto ahorrado (un solo pago).
 */
export function rentaMensual(saldo: number, anios: number, tasaEa: number): number {
  if (anios <= 0) return saldo;
  const n = anios * 12;
  const r = tasaMensualEa(tasaEa);
  return r === 0 ? saldo / n : (saldo * r) / (1 - Math.pow(1 + r, -n));
}

/** Limita un valor al rango permitido del campo. */
export function enRango(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor));
}

export interface PuntoEvolucion {
  /** Año desde el inicio (0 = hoy) */
  readonly anio: number;
  readonly etapa: 'ahorro' | 'retiro';
  /** Saldo con rentabilidad al cierre del año */
  readonly saldo: number;
  /** Lo aportado que sigue en el saldo (en el retiro baja en proporción al plazo) */
  readonly aportado: number;
}

/** Saldo y lo aportado año a año: etapa de ahorro (desde el año 0) y luego la de retiro con renta constante. */
export function serieEvolucion(
  inicial: number,
  aporte: number,
  incremento: number,
  aniosAhorro: number,
  tasaAhorro: number,
  aniosRetiro: number,
  tasaRetiro: number,
): PuntoEvolucion[] {
  const puntos: PuntoEvolucion[] = [{ anio: 0, etapa: 'ahorro', saldo: inicial, aportado: inicial }];
  const ra = tasaMensualEa(tasaAhorro);
  let saldo = inicial;
  let aportado = inicial;
  for (let a = 0; a < aniosAhorro; a++) {
    const cuota = aporte * Math.pow(1 + incremento / 100, a);
    for (let m = 0; m < 12; m++) {
      saldo = saldo * (1 + ra) + cuota;
      aportado += cuota;
    }
    puntos.push({ anio: a + 1, etapa: 'ahorro', saldo, aportado });
  }
  const renta = rentaMensual(saldo, aniosRetiro, tasaRetiro);
  const rr = tasaMensualEa(tasaRetiro);
  const base = aportado;
  for (let k = 0; k < aniosRetiro; k++) {
    for (let m = 0; m < 12; m++) saldo = saldo * (1 + rr) - renta;
    puntos.push({
      anio: aniosAhorro + k + 1,
      etapa: 'retiro',
      saldo: Math.max(0, saldo),
      aportado: Math.max(0, base * (1 - (k + 1) / aniosRetiro)),
    });
  }
  return puntos;
}

/** Paso «bonito» del eje (1, 2, 2,5, 4, 5 × 10ⁿ) que cubre el valor. */
export function pasoBonito(valor: number): number {
  if (valor <= 0) return 1;
  const e = Math.pow(10, Math.floor(Math.log10(valor)));
  for (const m of [1, 2, 2.5, 4, 5, 10]) if (m * e >= valor) return m * e;
  return 10 * e;
}
