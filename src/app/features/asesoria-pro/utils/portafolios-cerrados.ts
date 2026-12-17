// Los portafolios cerrados de un contrato en el acompañamiento al retirar: hoy no se pueden vender sus unidades, así que
// el retiro no sale de ellos. La marca de venta de Contigo manda; sin ella, el nombre y el vencimiento que trae (la
// misma regla de la revisión de estrategia y del Monitor: valorados-a-mercado.ts). Solo un portafolio con saldo puede
// estar cerrado. La nota del contrato («Algunos portafolios de este contrato están cerrados…») sigue como estaba.
import { TEXTOS_DETALLE } from '../constants/textos';
import {
  cerradoHoy,
  textoVencimiento,
  type ValoradoAMercado,
} from '../estrategia/logica/estrategia/valorados-a-mercado';
import { Portafolio } from '../interfaces/contrato';

/** ¿Está cerrado hoy? null si no (o si no tiene saldo). `hoy`: yyyy-mm-dd */
export function cerradoDePortafolio(p: Portafolio, hoy: string): ValoradoAMercado | null {
  return p.saldo > 0 ? cerradoHoy({ name: p.nombre, disponible: p.disponible }, hoy) : null;
}

/** La etiqueta de un portafolio cerrado: «Cerrado · Vence el …» o «Cerrado · Vencimiento por confirmar»; null si no */
export function etiquetaCerrado(p: Portafolio, hoy: string): string | null {
  const v = cerradoDePortafolio(p, hoy);
  return v ? TEXTOS_DETALLE.cerrado(textoVencimiento(v.vencimiento, hoy)) : null;
}

/**
 * De qué portafolios sale el retiro: el valor total repartido según el saldo de los portafolios abiertos (de los
 * cerrados no sale nada). Sin portafolios abiertos con saldo, ninguno.
 */
export function repartoDelRetiro(
  port: readonly Portafolio[],
  total: number,
  hoy: string,
): { nombre: string; valor: number }[] {
  const abiertos = port.filter((x) => !cerradoDePortafolio(x, hoy));
  const totP = abiertos.reduce((a, x) => a + x.saldo, 0);
  return totP > 0
    ? abiertos.map((x) => ({ nombre: x.nombre, valor: (x.saldo * total) / totP }))
    : [];
}
