import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { DatosAlternativas } from '../../../logica/estrategia/alternativas';
import {
  ARIA_PARCIAL,
  AYUDA_DISTRIBUCION,
  AYUDA_PARCIAL,
  AYUDA_TIPO_GESTION,
  calibradorVisible,
  cambioDeGestion,
  cambioDeParcial,
  evaluarDistribucion,
  fondoAbierto,
  listoParaDistribuir,
  nombresDe,
  opcionesParcial,
  resultadoAutogestion,
  sinCambiosAutogestion,
  TIPOS_GESTION,
  TITULO_PARCIAL,
  TITULO_TIPO_GESTION,
  tituloDistribucion,
} from '../../../logica/estrategia/autogestion';
import type { FondoAbierto } from '../../../logica/estrategia/detalle-fondo';
import { VentanaHistorico } from '../../../logica/estrategia/historico';
import { Pesos, redondear, TipoGestion } from '../../../logica/estrategia/propuesta';

import { DetalleFondo } from '../../../piezas/detalle-fondo/detalle-fondo';
import { Seccion } from '../../../piezas/seccion/seccion';
import { CambioMonitor, MonitorEstrategia } from '../monitor/monitor-estrategia';
import { ResultadoPropuesta } from '../resultado-propuesta/resultado-propuesta';


/** Lo que cambia el camino de autogestión (onCambiar de WN) */
export interface CambioAutogestion {
  gestion?: TipoGestion;
  parcial?: string | null;
  propuesta?: Pesos;
  ventana?: VentanaHistorico;
  nombres?: Record<string, string>;
}

/**
 * Camino «Autogestión» de Alternativas (CaminoAutogestion de Wealth Navigator), como «Gestiona tus inversiones» del
 * portal de clientes: sólo ejecución, sin análisis de conveniencia ni Recomendación Profesional. Primero el tipo de
 * gestión (total, parcial o de aportes futuros) y después el constructor: portafolios Skandia con sus porcentajes, el
 * calibrador y el resultado frente a hoy. Es una distribución hipotética para la conversación: la decide el cliente.
 */
@Component({
  selector: 'nc-camino-autogestion',
  imports: [DetalleFondo, MonitorEstrategia, ResultadoPropuesta, Seccion],
  templateUrl: './camino-autogestion.html',
  styleUrl: './camino-autogestion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CaminoAutogestion {
  readonly d = input.required<DatosAlternativas>();
  /** Distribución de hoy (pesos por portafolio, id en mayúsculas) */
  readonly hoy = input.required<Pesos>();
  /** Saldo de hoy por portafolio (id en mayúsculas) */
  readonly saldos = input.required<Record<string, number>>();
  readonly gestion = input.required<TipoGestion | null>();
  readonly parcial = input.required<string | null>();
  readonly propuesta = input.required<Pesos>();
  readonly ventana = input.required<VentanaHistorico>();
  readonly soloLectura = input.required<boolean>();
  readonly nombres = input.required<(id: string) => string>();
  readonly cambiar = output<CambioAutogestion>();

  protected readonly textos = {
    tipo: TITULO_TIPO_GESTION,
    ayudaTipo: AYUDA_TIPO_GESTION,
    parcial: TITULO_PARCIAL,
    ayudaParcial: AYUDA_PARCIAL,
    ariaParcial: ARIA_PARCIAL,
    ayudaDistribucion: AYUDA_DISTRIBUCION,
  };
  protected readonly tipos = TIPOS_GESTION;
  /** La descripción del tipo elegido, en una línea bajo el selector */
  protected readonly textoTipo = computed(
    () => this.tipos.find((t) => t.id === this.gestion())?.texto ?? null,
  );

  /** El portafolio abierto en el detalle */
  protected readonly detalle = signal<FondoAbierto | null>(null);
  protected readonly calibrando = signal(false);

  protected readonly opciones = computed(() =>
    opcionesParcial(this.hoy(), this.saldos(), this.nombres()),
  );
  protected readonly listo = computed(() => listoParaDistribuir(this.gestion(), this.parcial()));
  protected readonly titulo = computed(() => {
    const g = this.gestion();
    const p = this.parcial();
    return g ? tituloDistribucion(g, p ? this.nombres()(p) : null) : '';
  });
  /** Lo que se simula con la distribución: en gestión parcial, lo que queda en el contrato */
  protected readonly evaluar = computed(() =>
    evaluarDistribucion(this.gestion(), this.hoy(), this.parcial()),
  );
  protected readonly perfiles = computed(() => this.d().referencia?.perfiles ?? []);
  protected readonly verCalibrador = computed(() =>
    calibradorVisible(this.calibrando(), this.soloLectura(), this.propuesta()),
  );
  protected readonly resultado = computed(() => {
    const g = this.gestion();
    if (!g) return null;
    // Sin propuesta guardada (aportes futuros de antes), la misma que muestra el monitor: la de hoy
    const p = Object.keys(this.propuesta()).length || g === 'parcial' ? this.propuesta() : redondear(this.hoy());
    const r = resultadoAutogestion(g, this.hoy(), p, this.parcial());
    // En la parcial, sin portafolio elegido o con la lista vacía, la presentación igual se ve: sin cambios frente a hoy
    if (!r && g === 'parcial' && (!this.parcial() || !Object.keys(p).length))
      return resultadoAutogestion('total', this.hoy(), redondear(this.hoy()), null);
    return r;
  });

  /** Sin cambios frente a hoy: en la parcial, sin portafolio o con él al 100 %; en las otras, la distribución de hoy */
  protected readonly sinCambios = computed(() =>
    sinCambiosAutogestion(this.gestion(), this.parcial(), this.propuesta(), this.hoy()),
  );

  /** Lo que el monitor compara con hoy: la distribución resultante si ya suma 100; si no, la que se está armando */
  /** El periodo elegido en el monitor: el resultado y su resumen usan el mismo */
  protected readonly fechasMonitor = signal<{ desde: string; hasta: string } | null>(null);

  protected readonly nuevaMonitor = computed(() => this.resultado()?.propuesta ?? this.propuesta());

  protected elegirGestion(tipo: TipoGestion): void {
    this.cambiar.emit(cambioDeGestion(tipo, this.hoy(), this.parcial(), this.nombres()));
  }

  protected elegirParcial(id: string): void {
    this.cambiar.emit(cambioDeParcial(id, this.nombres()));
  }

  protected cambiarLista(c: CambioMonitor): void {
    this.cambiar.emit({ propuesta: c.propuesta, nombres: c.nombres });
  }

  protected aplicar(p: Pesos): void {
    this.cambiar.emit({ propuesta: p, nombres: nombresDe(p, this.nombres()) });
  }

  protected verDetalle(f: { id: string; nombre: string }): void {
    this.detalle.set(fondoAbierto(this.d(), f.id, f.nombre, this.hoy(), this.saldos()));
  }
}
