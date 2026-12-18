import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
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
        [nombreContrato]="nombreContrato()"
      />
      @if (conConcentraciones()) {
        <nc-es-concentraciones [c]="d().concentracion" [hasta]="hasta()" />
      }
      <nc-es-como-le-fue [contratos]="contratos()" />
      @if (conMercado()) {
        <nc-es-seccion [titulo]="tituloMercado" [ayuda]="ayudaMercado">
          <nc-es-mercado-relacionado [exposicion]="d().exposicion" />
        </nc-es-seccion>
      }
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
  private readonly datos = inject(DatosEstrategia);
  private readonly casos = inject(CasosEstrategia);
  private readonly store = inject(EstrategiaStore);

  /** «El mercado que lo toca» en la página; en Situación va en «Ver detalle» */
  readonly conMercado = input(true);
  /** «Concentraciones»; en Situación se oculta por ahora */
  readonly conConcentraciones = input(true);

  protected readonly consultandoTexto = CONSULTANDO_PORTAFOLIOS;
  /** Con las demoras del prototipo: la lista de contratos y, después, los puntos de cada uno */
  protected readonly consultando = computed(
    () => this.casos.consultando('contratos') || this.casos.consultando('posiciones'),
  );
  protected readonly tituloMercado = TITULO_MERCADO_PORTAFOLIO;
  protected readonly ayudaMercado = AYUDA_MERCADO_PORTAFOLIO;

  /** El contrato elegido en Situación */
  protected readonly contratos = computed(
    () =>
      this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? []).contratos ?? [],
  );
  protected readonly d = computed(() => this.datos.diagnostico(this.contratos()));
  /** El contrato elegido como en las fichas: su objetivo o, sin él, su número (null si no hay uno solo) */
  protected readonly nombreContrato = computed(() => {
    const [n, ...resto] = this.contratos();
    if (!n || resto.length) return null;
    const lista = this.datos.contratos();
    const c = lista.estado === 'ok' ? lista.datos.find((x) => x.numero === n) : undefined;
    return c?.nombre?.trim() || n;
  });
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
