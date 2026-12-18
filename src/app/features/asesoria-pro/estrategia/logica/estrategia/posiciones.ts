// Las posiciones del cliente para la revisión de su estrategia: cada portafolio de cada contrato con su saldo al final
// del periodo (los puntos de Contigo de cada contrato), y qué contratos admiten alternativas (pensión voluntaria y FIC; las
// obligatorias y las cesantías solo entran en el diagnóstico). Sin dependencias de la interfaz.
import type { ContratoComposicion } from '../portafolios/composicion-cliente';
import { nombreSimple } from '../portafolios/nombres';
import type { ContratoContigo, PortafolioContigo } from '../../interfaces/contigo';
import type { PosicionCliente } from '../../interfaces/estrategia';
import { marcaConsolidada } from './valorados-a-mercado';

/** Productos en los que el journey explora alternativas */
export const esVoluntario = (producto: string | null | undefined): boolean =>
  !!producto && /^(MFUND|FPV|FIC)/i.test(producto.trim());

export function posicionesDe(
  contratos: readonly ContratoContigo[],
  porContrato: Readonly<Record<string, readonly PortafolioContigo[] | null | undefined>>,
): PosicionCliente[] {
  return contratos.flatMap((c) =>
    (porContrato[c.numero] ?? []).flatMap((p): PosicionCliente[] =>
      p.saldoFinal !== null && p.saldoFinal > 0
        ? [
            {
              contrato: c.numero,
              nombreContrato: c.nombre ?? `${c.producto} ${c.numero}`,
              producto: p.producto ?? c.producto,
              portafolio: p.id,
              nombre: p.nombre,
              saldo: p.saldoFinal,
              tirPct: p.tirPct,
              aportes: p.aportes,
              retiros: p.retiros,
              ganancia: p.ganancia,
              disponible: p.disponible ?? null,
            },
          ]
        : [],
    ),
  );
}

/** Las posiciones como contratos para composicionCliente (portafolios/composicion-cliente.ts) */
export function contratosParaComposicion(
  posiciones: readonly PosicionCliente[],
): ContratoComposicion[] {
  const por = new Map<string, ContratoComposicion>();
  for (const p of posiciones) {
    const c = por.get(p.contrato) ?? {
      numero: p.contrato,
      nombre: p.nombreContrato,
      portafolios: [],
    };
    c.portafolios.push({ id: p.portafolio, saldo: p.saldo, nombre: nombreSimple(p.nombre) });
    por.set(p.contrato, c);
  }
  return [...por.values()];
}

/** Saldo por portafolio sumando los contratos, de mayor a menor */
export function saldosPorPortafolio(
  posiciones: readonly PosicionCliente[],
): { id: string; nombre: string; saldo: number }[] {
  const m = new Map<string, { id: string; nombre: string; saldo: number }>();
  for (const p of posiciones) {
    const x = m.get(p.portafolio) ?? { id: p.portafolio, nombre: p.nombre, saldo: 0 };
    x.saldo += p.saldo;
    m.set(p.portafolio, x);
  }
  return [...m.values()].sort((a, b) => b.saldo - a.saldo);
}

export const totalDe = (posiciones: readonly { saldo: number }[]) =>
  posiciones.reduce((t, p) => t + p.saldo, 0);

/**
 * La marca de venta de Contigo de cada portafolio de las posiciones (id en mayúsculas), con la regla de Contigo entre
 * contratos (marcaConsolidada): null si ninguno la trae o si no coinciden
 */
export function marcasVentaPorPortafolio(
  posiciones: readonly Pick<PosicionCliente, 'portafolio' | 'disponible'>[],
): ReadonlyMap<string, boolean | null> {
  const por = new Map<string, (boolean | null | undefined)[]>();
  for (const p of posiciones) {
    const id = p.portafolio.toUpperCase();
    por.set(id, [...(por.get(id) ?? []), p.disponible]);
  }
  return new Map([...por].map(([id, marcas]) => [id, marcaConsolidada(marcas)]));
}
