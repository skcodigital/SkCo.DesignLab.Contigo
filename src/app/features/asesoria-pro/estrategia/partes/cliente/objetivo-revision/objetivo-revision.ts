import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import type { ObjetivoRevision as Objetivo } from '../../../interfaces/valores';
import { TIPOS_OBJETIVO, type TipoObjetivo } from '../../../logica/estrategia/objetivo';
import {
  deRegistrado,
  fechaDePlazo,
  MAX_NOMBRE_OBJETIVO,
  nombreTipo,
  objetivoNuevo,
  type ObjetivoRegistrado,
  TEXTOS_OBJETIVO,
  textoCrearObjetivo,
  textoRegistrado,
  TIPO_OBJETIVO_INICIAL,
  type UnidadPlazo,
} from '../../../logica/estrategia/objetivo-revision';
import { CampoPesos } from '../campo-pesos/campo-pesos';
import { AvanceObjetivo } from './avance-objetivo/avance-objetivo';

/**
 * «Objetivos» (ObjetivoRevision de Wealth Navigator): asociar la revisión a un objetivo del cliente, opcional. Se elige
 * uno de los objetivos que ya tiene registrados o se crea uno con tipo, meta y fecha. Con meta y fecha muestra cuánto
 * representa hoy el saldo de los contratos marcados frente a la meta y cuánto tiempo falta.
 */
@Component({
  selector: 'nc-es-objetivo-revision',
  imports: [AvanceObjetivo, CampoPesos],
  templateUrl: './objetivo-revision.html',
  styleUrl: './objetivo-revision.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ObjetivoRevision {
  /** Los objetivos registrados que se ofrecen (los activos) */
  readonly registrados = input<readonly ObjetivoRegistrado[]>([]);
  readonly objetivo = input<Objetivo | null>(null);
  /** Saldo de los contratos marcados */
  readonly saldo = input.required<number>();
  /** «Hoy» (yyyy-mm-dd): la fecha mínima y desde dónde se cuenta el plazo */
  readonly hoy = input.required<string>();
  readonly soloLectura = input(false);
  readonly cambiar = output<Objetivo | null>();

  protected readonly textos = TEXTOS_OBJETIVO;
  protected readonly tipos = TIPOS_OBJETIVO;
  protected readonly maxNombre = MAX_NOMBRE_OBJETIVO;

  protected readonly creando = signal(false);
  protected readonly tipo = signal<TipoObjetivo>(TIPO_OBJETIVO_INICIAL);
  protected readonly nombre = signal('');
  /** Solo dígitos */
  protected readonly meta = signal('');
  /** Plazo en años o meses desde hoy (solo dígitos); antes era una fecha exacta */
  protected readonly plazo = signal('');
  protected readonly unidad = signal<UnidadPlazo>('anios');
  protected readonly unidades: readonly { id: UnidadPlazo; texto: string }[] = [
    { id: 'meses', texto: TEXTOS_OBJETIVO.meses },
    { id: 'anios', texto: TEXTOS_OBJETIVO.anios },
  ];

  protected readonly opciones = computed(() =>
    this.registrados().map((o) => ({ o, texto: textoRegistrado(o) })),
  );
  protected readonly textoCrear = computed(() => textoCrearObjetivo(this.registrados().length));
  protected readonly placeholderNombre = computed(() => nombreTipo(this.tipo()) ?? '');

  protected elegir(o: ObjetivoRegistrado): void {
    this.cambiar.emit(deRegistrado(o));
  }

  protected escribirNombre(e: Event): void {
    this.nombre.set((e.target as HTMLInputElement).value.slice(0, MAX_NOMBRE_OBJETIVO));
  }

  protected escribirPlazo(e: Event): void {
    const campo = e.target as HTMLInputElement;
    const v = campo.value.replace(/\D/g, '').slice(0, 3);
    campo.value = v;
    this.plazo.set(v);
  }



  protected crear(): void {
    this.cambiar.emit(
      objetivoNuevo({
        id: `nuevo-${Date.now()}`,
        tipo: this.tipo(),
        nombre: this.nombre(),
        meta: this.meta(),
        fecha: fechaDePlazo(this.hoy(), Number(this.plazo()), this.unidad()) ?? '',
      }),
    );
    this.creando.set(false);
    this.nombre.set('');
    this.meta.set('');
    this.plazo.set('');
    this.unidad.set('anios');
  }
}
