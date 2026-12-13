import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Icono } from '../../../components/icono/icono';
import { ParteId, PARTES_ESTRATEGIA, TEXTOS_ESTRATEGIA } from '../../constants/textos';
import { EstrategiaStore } from '../../state/estrategia.store';
import { filasDe } from './filas';

/**
 * La tarjeta «Resumen» (columna izquierda): cada parte con su número (✓ si está revisada), su nombre y, en las
 * revisadas, el lápiz para editarla; en la actual y las revisadas, sus filas. En un espacio de trabajo libre todas las
 * partes se pueden abrir.
 */
@Component({
  selector: 'nc-resumen-estrategia',
  imports: [Icono],
  templateUrl: './resumen-estrategia.html',
  styleUrl: './resumen-estrategia.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumenEstrategia {
  private readonly store = inject(EstrategiaStore);
  protected readonly porDefinir = TEXTOS_ESTRATEGIA.porDefinir;

  protected readonly secciones = computed(() => {
    const st = this.store.st();
    const completas = this.store.completas();
    const ro = this.store.soloLectura();
    return PARTES_ESTRATEGIA.map((p, i) => {
      const on = st.actual === p.id;
      const ok = completas.has(p.id) && !on;
      return {
        id: p.id,
        n: i + 1,
        nombre: p.nombre,
        on,
        ok,
        est: on ? 'on' : ok ? 'ok' : 'pend',
        sr: on
          ? TEXTOS_ESTRATEGIA.pasoActual
          : ok
            ? TEXTOS_ESTRATEGIA.pasoCompleta
            : TEXTOS_ESTRATEGIA.pasoPendiente,
        editar: `${ro ? 'Ver' : 'Editar'} ${p.nombre}`,
        filas: on || ok ? filasDe(p.id, st) : [],
      };
    });
  });

  protected ir(id: ParteId): void {
    this.store.ir(id);
  }
}
