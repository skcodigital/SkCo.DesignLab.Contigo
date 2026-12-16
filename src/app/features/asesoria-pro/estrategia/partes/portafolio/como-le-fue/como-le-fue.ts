import { GraficaDesempeno } from '../grafica-desempeno/grafica-desempeno';
import { LocationStrategy } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RUTAS } from '@core/constants/rutas';
import { Icono } from '../../../../components/icono/icono';
import {
  AYUDA_COMO_LE_FUE,
  celdasComoLeFue,
  COLUMNAS_COMO_LE_FUE,
  CONSULTANDO_COMO_LE_FUE,
  DESLIZA_TABLA,
  fondoDeFila,
  FUENTE_COMO_LE_FUE,
  ENLACE_COMO_LE_FUE,
  PERIODO_INICIAL_COMO_LE_FUE,
  PERIODOS,
  PREFIJO_FUENTE_COMO_LE_FUE,
  SIN_FILAS_COMO_LE_FUE,
  textoSinPuntosComoLeFue,
  tituloComoLeFue,
  totalComoLeFue,
  ventanaComoLeFue,
  type PeriodoComoLeFue,
} from '../../../logica/estrategia/como-le-fue';
import type { FilaDesempeno } from '../../../logica/estrategia/desempeno';
import type { FondoAbierto } from '../../../logica/estrategia/detalle-fondo';
import { PERIODO_DIAGNOSTICO } from '../../../logica/estrategia/datos';
import { CasosEstrategia } from '../../../state/casos-estrategia';
import { DatosEstrategia } from '../../../state/datos-estrategia';
import { Cargando } from '../../../piezas/cargando/cargando';
import { ChipPeriodo } from '../../../piezas/chip-periodo/chip-periodo';
import { DetalleFondo } from '../../../piezas/detalle-fondo/detalle-fondo';
import { Fuente } from '../../../piezas/fuente/fuente';
import { Seccion } from '../../../piezas/seccion/seccion';
import { SinDato } from '../../../piezas/sin-dato/sin-dato';
import { Minigrafica } from '../minigrafica/minigrafica';

/**
 * «Cómo le fue» de la parte Portafolio (ComoLeFue de WN): cada portafolio de los contratos marcados en el periodo que
 * elija el asesor (3 y 6 meses, año corrido, 12 y 24 meses o desde el inicio), con su minigráfica del valor de unidad,
 * saldo, aportes, retiros, ganancia y TIR. Tocar un portafolio abre su detalle en el mismo periodo.
 */
@Component({
  selector: 'nc-es-como-le-fue',
  imports: [
    Cargando,
    Seccion,
    Fuente,
    SinDato,
    ChipPeriodo,
    DetalleFondo,
    Minigrafica,
    Icono,
    GraficaDesempeno,
  ],
  templateUrl: './como-le-fue.html',
  styleUrl: './como-le-fue.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComoLeFue {
  private readonly datos = inject(DatosEstrategia);
  private readonly casos = inject(CasosEstrategia);

  /** Los contratos marcados en la parte Cliente */
  readonly contratos = input.required<readonly string[]>();

  protected readonly periodos = PERIODOS;
  protected readonly columnas = COLUMNAS_COMO_LE_FUE;
  protected readonly ayuda = AYUDA_COMO_LE_FUE;
  /** «Analizar en el navegador» de WN: en el DesignLab abre el Monitor del cliente en otra pestaña */
  protected readonly enlace = ENLACE_COMO_LE_FUE;
  protected readonly desliza = DESLIZA_TABLA;
  protected readonly sinFilas = SIN_FILAS_COMO_LE_FUE;
  protected readonly fuente = FUENTE_COMO_LE_FUE;
  protected readonly prefijoFuente = PREFIJO_FUENTE_COMO_LE_FUE;
  protected readonly consultandoTexto = CONSULTANDO_COMO_LE_FUE;
  /** El Monitor del cliente (con la base de la app: el DesignLab se publica en una subcarpeta) */
  protected readonly hrefMonitor = inject(LocationStrategy).prepareExternalUrl(
    `/${RUTAS.ficha}/${RUTAS.monitor}`,
  );

  protected readonly periodo = signal<PeriodoComoLeFue>(PERIODO_INICIAL_COMO_LE_FUE);
  /** El portafolio cuyo detalle está abierto */
  protected readonly abierto = signal<FondoAbierto | null>(null);

  protected readonly d = computed(() =>
    this.datos.desempeno([...this.contratos()], this.periodo()),
  );
  /**
   * Con las demoras del prototipo, mientras llegan los puntos de otro periodo (los de 12 meses llegaron con la parte)
   */
  protected readonly consultando = computed(() => {
    const p = this.periodo();
    return (
      p !== PERIODO_DIAGNOSTICO &&
      this.casos.consultando('desempeno', `${p}:${[...this.contratos()].sort().join(',')}`)
    );
  });
  private readonly total = computed(() => totalComoLeFue(this.d().filas));
  protected readonly titulo = computed(() => tituloComoLeFue(this.periodo()));
  protected readonly ventana = computed(() => ventanaComoLeFue(this.periodo(), this.d()));
  protected readonly filas = computed(() =>
    this.d().filas.map((f) => ({ f, x: celdasComoLeFue(f, this.periodo(), this.total()) })),
  );
  protected readonly sinPuntos = computed(() => textoSinPuntosComoLeFue(this.d().sinPuntos));
  /** El nombre de cada contrato para la burbuja de las marcas (el que le puso el cliente o su número) */
  protected readonly nombresContratos = computed(() => {
    const c = this.datos.posiciones().contratos;
    const lista = c?.estado === 'ok' ? c.datos : [];
    return Object.fromEntries(
      lista.map((x) => [x.numero, x.nombre?.trim() || `Contrato ${x.numero}`]),
    );
  });

  protected abrir(f: FilaDesempeno, e?: Event): void {
    e?.stopPropagation();
    this.abierto.set(fondoDeFila(f, this.periodo(), this.total()));
  }
}
