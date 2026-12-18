import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Aviso } from '../../piezas/aviso/aviso';
import { Cargando } from '../../piezas/cargando/cargando';
import type { ValorAlternativas } from '../../interfaces/valores';
import {
  avisoAlternativas,
  CAMINOS,
  CONSULTANDO_ALTERNATIVAS,
  nombresAlternativas,
  ponerAlternativas,
  saldoVoluntario,
  textoContexto,
  textoObjetivoContexto,
  TITULO_CAMINO,
  VENTANA_POR_DEFECTO,
  voluntarioDe,
} from '../../logica/estrategia/parte-alternativas';
import { objetivoGuardado } from '../../logica/estrategia/objetivo';
import type { Camino } from '../../logica/estrategia/propuesta';
import { fmtPesosCorto } from '../../logica/portafolios/formato';
import { CasosEstrategia } from '../../state/casos-estrategia';
import { DatosEstrategia } from '../../state/datos-estrategia';
import { EstrategiaStore } from '../../state/estrategia.store';
import { CaminoAutogestion } from './autogestion/camino-autogestion';
import { CaminoInvested } from './invested/camino-invested';
import { resaltar } from './resaltar';

/**
 * Parte «Alternativas» del journey de estrategia (ParteAlternativas de Wealth Navigator), como «Gestión de
 * portafolios» del portal de clientes: dos caminos sobre los contratos marcados en la parte Cliente. La Estrategia
 * Invested se asigna con una Recomendación Profesional en Contigo; la Autogestión es un servicio de sólo ejecución.
 * Cada camino muestra la composición frente a hoy y la gráfica histórica. Nada aquí es una recomendación ni una orden.
 */
@Component({
  selector: 'nc-parte-alternativas',
  imports: [Aviso, Cargando, CaminoAutogestion, CaminoInvested],
  templateUrl: './parte-alternativas.html',
  styleUrl: './parte-alternativas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParteAlternativas {
  private readonly store = inject(EstrategiaStore);
  private readonly datos = inject(DatosEstrategia);
  private readonly casos = inject(CasosEstrategia);

  protected readonly consultandoTexto = CONSULTANDO_ALTERNATIVAS;
  /** Con las demoras del prototipo: los contratos, sus posiciones y el catálogo de alternativas de Monitor */
  protected readonly consultando = computed(
    () =>
      this.casos.consultando('contratos') ||
      this.casos.consultando('posiciones') ||
      this.casos.consultando('alternativas'),
  );
  protected readonly tituloCamino = TITULO_CAMINO;
  /** Línea «Sobre $X voluntarios en N contratos» omitida por ahora. */
  protected readonly mostrarContexto = false;
  protected readonly caminos = CAMINOS;
  /** La descripción del camino elegido, en una línea bajo el selector */
  protected readonly textoCamino = computed(
    () => this.caminos.find((c) => c.id === this.camino())?.texto ?? null,
  );

  protected readonly valor = this.store.alternativas;
  protected readonly soloLectura = this.store.soloLectura;

  /**
   * Los contratos sobre los que va la conversación (los marcados en Cliente o los de la misión). Sin la lista de
   * contratos de Contigo no hay sobre qué explorar: se toma como ninguno.
   */
  private readonly contratos = computed(
    () =>
      this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? [])
        .contratos ?? [],
  );
  protected readonly d = computed(() => this.datos.alternativas(this.contratos()));
  private readonly voluntario = computed(() => voluntarioDe(this.d().diagnostico.pos.posiciones));
  protected readonly hoy = computed(() => this.voluntario().hoy);
  protected readonly saldos = computed(() => this.voluntario().saldos);
  protected readonly saldoAl = computed(() => this.d().diagnostico.pos.hasta);
  protected readonly nombres = computed(() =>
    nombresAlternativas(this.d(), this.voluntario().vol, this.valor().nombres),
  );
  protected readonly aviso = computed(() =>
    avisoAlternativas(this.contratos(), this.d(), this.voluntario().vol),
  );

  /** «Sobre $495,5 M voluntarios en 3 contratos marcados», con el saldo en negrilla */
  protected readonly contexto = computed(() => {
    const saldo = saldoVoluntario(this.voluntario().vol);
    return resaltar(textoContexto(saldo, this.contratos().length), [fmtPesosCorto(saldo)]);
  });
  /** Solo con «Objetivo del cliente» activo (ESTADO_OBJETIVO_CLIENTE); en «Muy pronto», null */
  protected readonly objetivo = computed(() =>
    textoObjetivoContexto(
      objetivoGuardado(this.store.cliente().objetivo),
      saldoVoluntario(this.voluntario().vol),
      this.datos.hoy,
    ),
  );

  protected readonly camino = computed(() => this.valor().camino ?? null);
  protected readonly ventana = computed(() => this.valor().ventana ?? VENTANA_POR_DEFECTO);

  protected elegirCamino(camino: Camino): void {
    this.poner({ camino });
  }

  /** Guarda lo nuevo sobre lo de antes, sumando los nombres (poner de WN) */
  protected poner(c: Partial<ValorAlternativas>): void {
    const v = this.store.alternativas();
    this.store.cambiarAlternativas({ ...v, ...ponerAlternativas(v, c) });
  }
}
