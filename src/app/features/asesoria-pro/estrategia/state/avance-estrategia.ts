// Si se puede pasar del paso 1: sin un contrato de Multifund marcado (porque no tiene, Contigo no los entregó o la
// consulta falló) no hay sobre qué armar la estrategia, así que «Continuar» y los pasos siguientes quedan bloqueados.
import { computed, inject, Injectable } from '@angular/core';
import { DatosEstrategia } from './datos-estrategia';
import { EstrategiaStore } from './estrategia.store';

export const BLOQUEO_SIN_CONTRATO =
  'Para continuar necesitas un contrato de Multifund marcado. Sin él no se puede armar la estrategia.';

@Injectable({ providedIn: 'root' })
export class AvanceEstrategia {
  private readonly datos = inject(DatosEstrategia);
  private readonly store = inject(EstrategiaStore);

  /** No hay contrato para la conversación (y no es una conversación ya cerrada, en solo lectura) */
  readonly sinContrato = computed(
    () =>
      !this.store.soloLectura() &&
      !(this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? []).contratos ?? [])
        .length,
  );
}
