import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  untracked,
  signal,
} from '@angular/core';
import { BarraReparto } from '../../../piezas/barra-reparto/barra-reparto';
import { Etiqueta } from '../../../piezas/etiqueta/etiqueta';
import { Fuente } from '../../../piezas/fuente/fuente';
import { Seccion } from '../../../piezas/seccion/seccion';
import { SinDato } from '../../../piezas/sin-dato/sin-dato';
import type { ValorAlternativas } from '../../../interfaces/valores';
import { DatosAlternativas } from '../../../logica/estrategia/alternativas';
import type { VentanaHistorico } from '../../../logica/estrategia/historico';
import {
  AYUDA_INVESTED,
  composicionMezcla,
  ETIQUETA_INVEST_ED,
  etiquetaBarraMezcla,
  FUENTE_MEZCLAS,
  mezclaElegida,
  opcionesMezcla,
  pesosDeMezcla,
  portafoliosDeMezcla,
  preseleccionPorPoner,
  PREFIJO_FUENTE_MEZCLAS,
  SIN_PESOS_MEZCLA,
  SU_ULTIMA_RP,
  textoReferencia,
  textoSinId,
  textoSinPesos,
  TITULO_INVESTED,
  verPortafoliosMezcla,
} from '../../../logica/estrategia/parte-alternativas';
import type { Pesos } from '../../../logica/estrategia/propuesta';
import { fmtP0 } from '../../../logica/portafolios/analisis-ficha';
import { composicionCliente } from '../../../logica/portafolios/composicion-cliente';
import { DonaComposicion } from '../../../piezas/dona-composicion/dona-composicion';
import { ResultadoPropuesta } from '../resultado-propuesta/resultado-propuesta';

/**
 * El camino «Estrategia Invested de Skandia» (CaminoInvested de Wealth Navigator): la mezcla de su última
 * Recomendación Profesional o, sin ella, las mezclas que Monitor asocia al perfil de los contratos marcados; la elegida
 * se compara con lo de hoy. Se asigna con una Recomendación Profesional en Contigo, nunca desde aquí.
 */
@Component({
  selector: 'nc-camino-invested',
  imports: [BarraReparto, DonaComposicion, Etiqueta, Fuente, ResultadoPropuesta, Seccion, SinDato],
  templateUrl: './camino-invested.html',
  styleUrl: './camino-invested.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CaminoInvested {
  readonly d = input.required<DatosAlternativas>();
  readonly hoy = input.required<Pesos>();
  readonly saldos = input.required<Readonly<Record<string, number>>>();
  readonly saldoAl = input.required<string | null>();
  readonly mezcla = input.required<string | null>();
  readonly ventana = input.required<VentanaHistorico>();
  readonly soloLectura = input.required<boolean>();
  readonly nombres = input.required<(id: string) => string>();
  /** onCambiar de WN */
  readonly cambiar = output<Partial<ValorAlternativas>>();

  protected readonly titulo = TITULO_INVESTED;
  protected readonly ayuda = AYUDA_INVESTED;
  protected readonly etiquetaInvestEd = ETIQUETA_INVEST_ED;
  protected readonly suUltimaRp = SU_ULTIMA_RP;
  protected readonly sinPesos = SIN_PESOS_MEZCLA;
  protected readonly fuente = FUENTE_MEZCLAS;
  protected readonly prefijoFuente = PREFIJO_FUENTE_MEZCLAS;
  protected readonly fmtP0 = fmtP0;

  protected readonly referencia = computed(() => this.d().referencia);
  protected readonly texto = computed(() => textoReferencia(this.referencia()));
  protected readonly opciones = computed(() =>
    opcionesMezcla(this.d()).map((m) => {
      const a = composicionMezcla(this.d(), m.id);
      return {
        id: m.id,
        nombre: m.nombre,
        rp: this.referencia()?.preseleccionada === m.id,
        clase: a?.clase ?? null,
        etiqueta: a ? etiquetaBarraMezcla(a) : '',
      };
    }),
  );
  protected readonly elegida = computed(() => mezclaElegida(this.mezcla(), this.referencia()));
  protected readonly m = computed(() => this.d().mezclas.find((x) => x.id === this.elegida()));
  private readonly deMezcla = computed(() => pesosDeMezcla(this.m()));
  protected readonly pesos = computed(() => this.deMezcla().pesos);
  protected readonly conPesos = computed(() => Object.keys(this.pesos()).length > 0);
  protected readonly sinId = computed(() => {
    const s = this.deMezcla().sinId;
    return s.length ? textoSinId(s) : null;
  });
  protected readonly portafolios = computed(() => {
    const m = this.m();
    return m ? portafoliosDeMezcla(m) : [];
  });
  protected readonly verPortafolios = computed(() => {
    const m = this.m();
    return m ? verPortafoliosMezcla(m, this.portafolios().length).replace(/^Ver los/, 'Los') : '';
  });

  // Los portafolios de la mezcla como la composición «Por portafolio» del paso 2 (los pesos de la mezcla hacen de saldo)
  protected readonly activa = signal<string | null>(null);
  protected readonly composicion = computed(() => {
    const ps = this.portafolios();
    return composicionCliente(
      [
        {
          numero: 'mezcla',
          nombre: this.m()?.nombre ?? '',
          portafolios: ps.map((p, i) => ({ id: p.id ?? `p${i}`, saldo: p.pct, nombre: p.nombre })),
        },
      ],
      new Map(),
      'portafolio',
    );
  });
  protected readonly textoSinPesos = computed(() => {
    const m = this.m();
    return m ? textoSinPesos(m) : '';
  });

  constructor() {
    // La mezcla de la Recomendación Profesional queda elegida (el asesor la puede cambiar)
    effect(() => {
      const c = preseleccionPorPoner(this.soloLectura(), this.mezcla(), this.d());
      if (c) untracked(() => this.cambiar.emit(c));
    });
  }

  protected elegir(id: string, nombre: string): void {
    this.cambiar.emit({ mezcla: id, nombres: { [id]: nombre } });
  }
}
