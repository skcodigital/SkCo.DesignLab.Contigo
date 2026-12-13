import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  AYUDA_MERCADO_PORTAFOLIO,
  avisoPortafolio,
  CONSULTANDO_PORTAFOLIOS,
  contratosInvertidos,
  TITULO_MERCADO_PORTAFOLIO,
  todosLosPortafolios,
} from '../../logica/estrategia/parte-portafolio';
import { Aviso } from '../../piezas/aviso/aviso';
import { Cargando } from '../../piezas/cargando/cargando';
import { Seccion } from '../../piezas/seccion/seccion';
import { CasosEstrategia } from '../../state/casos-estrategia';
import { DatosEstrategia } from '../../state/datos-estrategia';
import { EstrategiaStore } from '../../state/estrategia.store';
import { ComoLeFue } from './como-le-fue/como-le-fue';
import { Concentraciones } from './concentraciones/concentraciones';
import { EnQueEstaInvertido } from './en-que-esta-invertido/en-que-esta-invertido';
import { MercadoRelacionado } from './mercado/mercado-relacionado';

/**
 * Parte Portafolio (PartePortafolio de WN), solo con los contratos marcados en la parte Cliente: en qué está invertido,
 * las concentraciones, cómo le fue en el periodo que elija el asesor y el mercado que lo toca. No guarda valores: lo
 * que el asesor cambia aquí (vista, periodo, detalle) es de la pantalla.
 */
@Component({
  selector: 'nc-parte-portafolio',
  imports: [
    Aviso,
    Cargando,
    Seccion,
    EnQueEstaInvertido,
    Concentraciones,
    ComoLeFue,
    MercadoRelacionado,
  ],
  template: `
    @if (consultando()) {
      <nc-es-cargando [texto]="consultandoTexto" />
    } @else if (aviso(); as a) {
      <nc-es-aviso [titulo]="a.titulo" [texto]="a.texto" />
    } @else {
      <nc-es-en-que-esta-invertido
        [contratos]="invertidos()"
        [fichas]="fichas()"
        [saldoAl]="hasta()"
      />
      <nc-es-concentraciones [c]="d().concentracion" [hasta]="hasta()" />
      <nc-es-como-le-fue [contratos]="contratos()" />
      <nc-es-seccion [titulo]="tituloMercado" [ayuda]="ayudaMercado">
        <nc-es-mercado-relacionado [exposicion]="d().exposicion" />
      </nc-es-seccion>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-width: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PartePortafolio {
  private readonly store = inject(EstrategiaStore);
  private readonly datos = inject(DatosEstrategia);
  private readonly casos = inject(CasosEstrategia);

  protected readonly consultandoTexto = CONSULTANDO_PORTAFOLIOS;
  /** Con las demoras del prototipo: la lista de contratos y, después, los puntos de cada uno */
  protected readonly consultando = computed(
    () => this.casos.consultando('contratos') || this.casos.consultando('posiciones'),
  );
  protected readonly tituloMercado = TITULO_MERCADO_PORTAFOLIO;
  protected readonly ayudaMercado = AYUDA_MERCADO_PORTAFOLIO;

  /** Los contratos sobre los que va la conversación (los marcados en Cliente o los de la misión) */
  protected readonly contratos = computed(
    () =>
      this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? [])
        .contratos ?? [],
  );
  protected readonly d = computed(() => this.datos.diagnostico(this.contratos()));
  protected readonly hasta = computed(() => this.d().pos.hasta);
  protected readonly aviso = computed(() =>
    avisoPortafolio(this.contratos(), this.d().pos.posiciones),
  );
  /** Las fichas guardadas van por id en mayúsculas */
  protected readonly invertidos = computed(() =>
    contratosInvertidos(
      this.d().pos.posiciones.map((p) => ({ ...p, portafolio: p.portafolio.toUpperCase() })),
    ),
  );
  protected readonly fichas = computed(() =>
    this.datos.fichas(todosLosPortafolios(this.invertidos())),
  );
}
