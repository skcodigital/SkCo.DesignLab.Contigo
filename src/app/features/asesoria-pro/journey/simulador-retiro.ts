import { DestroyRef, inject, Injectable } from '@angular/core';
import { EstadoConversacion } from '../interfaces/conversacion';
import { ConversacionesStore } from '../state/conversaciones.store';
import { pedidosSimulacion } from '../utils/calculos';
import { respuestaSimulacion } from '../utils/simulacion';

/** Espera de la simulación ficticia (1 a 1,5 s), escalonada por contrato, para ver el esqueleto y «Simulando con Skandia…». */
const ESPERA_MS = 1000;
const ESCALON_MS = 150;
const ESCALONES = 4;

/**
 * Simula en paralelo la respuesta de Skandia para cada contrato que cubre lo que necesita el cliente, con datos
 * ficticios y sin HTTP. Se provee en `nc-journey`: al cerrarlo se cancelan las que estaban en camino.
 */
@Injectable()
export class SimuladorRetiro {
  private readonly store = inject(ConversacionesStore);
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.timers.forEach((t) => clearTimeout(t));
      this.timers.clear();
      this.store.descartarSimulacionesPendientes();
    });
  }

  /** Pide las simulaciones que faltan para el monto de la conversación (cada una queda «cargando» hasta que llega). */
  pedir(st: EstadoConversacion): void {
    pedidosSimulacion(st).forEach((p, i) => {
      this.store.registrarSimulacion(p.clave, { estado: 'cargando' });
      const t = setTimeout(
        () => {
          this.timers.delete(t);
          this.store.registrarSimulacion(p.clave, respuestaSimulacion(p.contrato, p.valor));
        },
        ESPERA_MS + (i % ESCALONES) * ESCALON_MS,
      );
      this.timers.add(t);
    });
  }
}
