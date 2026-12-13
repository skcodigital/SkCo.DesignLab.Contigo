import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { guardarSesion, leerSesion } from '@core/utils/safe-storage';
import { TEXTOS_PROTOTIPO } from '../../constants/prototipo';
import { CasoId, CASOS_ESTRATEGIA } from '../../data/casos';
import { CasosEstrategia } from '../../state/casos-estrategia';
import { EstrategiaUiStore } from '../../state/estrategia-ui.store';
import { EstrategiaStore } from '../../state/estrategia.store';

const CLAVE_ABIERTO = 'nc-estrategia-prototipo';

/**
 * Panel del prototipo de diseño (PanelDiseno de Wealth Navigator), solo en el journey de estrategia: los casos
 * ficticios y qué muestra cada uno, las demoras como en producción y empezar de nuevo. No es parte del diseño de
 * Contigo. En Lovable va abajo a la izquierda; aquí, abajo a la derecha, porque a la izquierda están el menú de la app y
 * el riel de SAMI. Empieza recogido y se recuerda en la sesión.
 */
@Component({
  selector: 'nc-prototipo-estrategia',
  templateUrl: './prototipo-estrategia.html',
  styleUrl: './prototipo-estrategia.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrototipoEstrategia {
  private readonly store = inject(EstrategiaStore);
  private readonly ui = inject(EstrategiaUiStore);
  protected readonly casos = inject(CasosEstrategia);

  protected readonly textos = TEXTOS_PROTOTIPO;
  protected readonly lista = CASOS_ESTRATEGIA;
  protected readonly abierto = signal(leerSesion(CLAVE_ABIERTO) === 'si');

  protected cambiarAbierto(v: boolean): void {
    this.abierto.set(v);
    guardarSesion(CLAVE_ABIERTO, v ? 'si' : 'no');
  }

  /** Otro caso es otra situación del cliente: la conversación empieza de nuevo, en Cliente */
  protected elegir(caso: CasoId): void {
    if (caso === this.casos.caso()) return;
    this.casos.elegir(caso);
    this.empezar();
  }

  protected cambiarDemoras(): void {
    this.casos.cambiarDemoras(!this.casos.demoras());
  }

  protected empezarDeNuevo(): void {
    this.casos.consultarDeNuevo();
    this.empezar();
  }

  private empezar(): void {
    this.ui.cerrarDetalle();
    this.store.empezarDeNuevo();
  }
}
