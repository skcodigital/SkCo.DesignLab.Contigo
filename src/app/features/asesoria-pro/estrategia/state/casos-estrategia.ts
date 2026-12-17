import { Injectable, signal } from '@angular/core';
import { guardarLocal, guardarSesion, leerLocal, leerSesion } from '@core/utils/safe-storage';
import { CASO_INICIAL, CasoId, esCaso } from '../data/casos';

const CLAVE_CASO = 'nc-estrategia-caso';
const CLAVE_DEMORAS = 'nc-estrategia-demoras';

/** Las consultas a Contigo que el journey espera (las de los hooks del laboratorio de Lovable) */
export type Consulta =
  'contratos' | 'posiciones' | 'perfil' | 'alternativas' | 'mercado' | 'desempeno' | 'fondos';

/**
 * Cuánto tarda cada consulta en producción, aproximado (como DEMORA_MS del prototipo de diseño de Lovable): los
 * contratos llegan primero; las posiciones esperan los puntos de cada contrato, el más lento de ellos; el perfil encadena
 * contratos, el detalle de cada pensión voluntaria y las Recomendaciones Profesionales.
 */
export const DEMORAS_MS: Readonly<Record<Consulta, number>> = {
  contratos: 900,
  posiciones: 3300,
  perfil: 1500,
  alternativas: 1200,
  mercado: 900,
  desempeno: 1800,
  fondos: 600,
};

/**
 * El caso del panel «Prototipo» del journey de estrategia y las demoras como en producción. No es parte del diseño de
 * Contigo: sirve para revisar el diseño con otras situaciones y ver los «Consultando…» de cada parte. El caso se
 * recuerda con las conversaciones (localStorage); las demoras, solo en la sesión y apagadas al empezar.
 *
 * Con demoras, cada consulta se «hace» la primera vez que una parte la pide y queda lista después de su demora; desde
 * ahí se reutiliza (como la caché de React Query en Lovable). Cambiar de caso o prender las demoras vuelve a consultar.
 */
@Injectable({ providedIn: 'root' })
export class CasosEstrategia {
  private readonly _caso = signal<CasoId>(casoGuardado());
  private readonly _demoras = signal(leerSesion(CLAVE_DEMORAS) === 'si');
  /** Las consultas que ya llegaron */
  private readonly listas = signal<ReadonlySet<string>>(new Set());
  /** Las que están en camino, con su temporizador */
  private readonly enCamino = new Map<string, ReturnType<typeof setTimeout>>();

  /** Cuántas consultas siguen en camino (para el «cargando» con SAMI al cambiar de paso) */
  private readonly _pendientes = signal(0);
  readonly pendientes = this._pendientes.asReadonly();

  readonly caso = this._caso.asReadonly();
  readonly demoras = this._demoras.asReadonly();

  /**
   * Si la consulta todavía está en camino. `clave` separa consultas del mismo tipo (un periodo, unos portafolios).
   * Leerla la empieza: se lee desde los `computed` de las partes, como un hook que consulta al montarse.
   */
  consultando(consulta: Consulta, clave = ''): boolean {
    if (!this._demoras()) return false;
    const id = clave ? `${consulta}:${clave}` : consulta;
    if (this.listas().has(id)) return false;
    if (!this.enCamino.has(id)) {
      this.enCamino.set(
        id,
        setTimeout(() => {
          this.enCamino.delete(id);
          this.listas.update((s) => new Set(s).add(id));
          this._pendientes.set(this.enCamino.size);
        }, DEMORAS_MS[consulta]),
      );
      // Se lee desde `computed`, donde no se puede escribir una señal: se cuenta justo después
      queueMicrotask(() => this._pendientes.set(this.enCamino.size));
    }
    return true;
  }

  elegir(caso: CasoId): void {
    this._caso.set(caso);
    guardarLocal(CLAVE_CASO, caso);
    this.consultarDeNuevo();
  }

  cambiarDemoras(activas: boolean): void {
    this._demoras.set(activas);
    guardarSesion(CLAVE_DEMORAS, activas ? 'si' : 'no');
    this.consultarDeNuevo();
  }

  /** Olvida lo consultado: la próxima vez que una parte lo pida, vuelve a tardar */
  consultarDeNuevo(): void {
    for (const t of this.enCamino.values()) clearTimeout(t);
    this.enCamino.clear();
    this.listas.set(new Set());
    this._pendientes.set(0);
  }
}

function casoGuardado(): CasoId {
  const v = leerLocal(CLAVE_CASO);
  return esCaso(v) ? v : CASO_INICIAL;
}
