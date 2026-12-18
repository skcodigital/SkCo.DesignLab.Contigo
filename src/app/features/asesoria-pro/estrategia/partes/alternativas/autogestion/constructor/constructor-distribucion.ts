import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import type { DatosAlternativas } from '../../../../logica/estrategia/alternativas';
import {
  agregarPeso,
  candidatosConstructor,
  composicionEnConstructor,
  detalleCandidato,
  etiquetaHoyPeso,
  nombresDe,
  partesIguales,
  ponerPeso,
  quitarPeso,
  TEXTOS_CONSTRUCTOR,
  textoSuma,
  tituloCalibrar,
} from '../../../../logica/estrategia/autogestion';
import { pesosValidos, sumaPesos, type Pesos } from '../../../../logica/estrategia/propuesta';
import { Etiqueta } from '../../../../piezas/etiqueta/etiqueta';
import { DatosEstrategia } from '../../../../state/datos-estrategia';
import { BotonDetalle } from './boton-detalle';

/** Un cambio de la lista: los porcentajes y el nombre de cada portafolio */
export interface CambioLista {
  propuesta: Pesos;
  nombres: Record<string, string>;
}

/**
 * El constructor de la distribución de Autogestión (Constructor de Autogestion en Wealth Navigator): los portafolios de
 * la lista con su porcentaje (número y deslizador), cuánto suman, repartir en partes iguales, abrir el calibrador y el
 * buscador para agregar portafolios Skandia. El nombre de cada portafolio abre su detalle.
 */
@Component({
  selector: 'nc-es-constructor-distribucion',
  imports: [Etiqueta, BotonDetalle],
  templateUrl: './constructor-distribucion.html',
  styleUrl: './constructor-distribucion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConstructorDistribucion {
  private readonly datos = inject(DatosEstrategia);
  readonly d = input.required<DatosAlternativas>();
  readonly hoy = input.required<Pesos>();
  readonly propuesta = input.required<Pesos>();
  readonly soloLectura = input.required<boolean>();
  readonly nombres = input.required<(id: string) => string>();
  /** Si el calibrador está abierto */
  readonly calibrando = input.required<boolean>();
  readonly cambiar = output<CambioLista>();
  /** Abre el detalle del portafolio (como el de Monitor) */
  readonly verDetalle = output<{ id: string; nombre: string }>();
  /** Abre o cierra el calibrador */
  readonly calibrar = output<void>();

  protected readonly t = TEXTOS_CONSTRUCTOR;
  protected readonly texto = signal('');
  protected readonly soloConFicha = signal(true);

  protected readonly filas = computed(() => {
    const p = this.propuesta();
    const hoy = this.hoy();
    const d = this.d();
    const nombres = this.nombres();
    return Object.keys(p).map((id) => {
      const nombre = nombres(id);
      return {
        id,
        nombre,
        hoy: hoy[id] ? etiquetaHoyPeso(hoy[id]) : null,
        composicion: composicionEnConstructor(d, id),
        valor: p[id] ?? 0,
        aria: TEXTOS_CONSTRUCTOR.ariaPorcentaje(nombre),
        quitar: TEXTOS_CONSTRUCTOR.ariaQuitar(nombre),
      };
    });
  });
  protected readonly suma = computed(() => textoSuma(sumaPesos(this.propuesta())));
  protected readonly validos = computed(() => pesosValidos(this.propuesta()));
  protected readonly tituloCalibrar = computed(() => tituloCalibrar(this.propuesta()));
  protected readonly candidatos = computed(() =>
    candidatosConstructor(
      this.d(),
      Object.keys(this.propuesta()),
      this.texto(),
      this.soloConFicha(),
      this.datos.hoy,
    ).map((f) => ({ ...f, detalle: detalleCandidato(f) })),
  );

  /** Un porcentaje escrito o deslizado: entero entre 0 y 100 (el campo muestra lo que queda, como en React) */
  protected poner(id: string, e: Event): void {
    const campo = e.target as HTMLInputElement;
    const p = ponerPeso(this.propuesta(), id, Number(campo.value));
    const v = p[id] ?? 0;
    if (campo.value === '' || Number(campo.value) !== v) campo.value = String(v);
    this.emitir(p);
  }

  protected quitar(id: string): void {
    this.emitir(quitarPeso(this.propuesta(), id));
  }

  protected repartir(): void {
    this.emitir(partesIguales(Object.keys(this.propuesta())));
  }

  /** Un portafolio nuevo entra con lo que falta para 100 */
  protected agregar(id: string, nombre: string): void {
    const p = agregarPeso(this.propuesta(), id);
    this.cambiar.emit({ propuesta: p, nombres: { ...nombresDe(p, this.nombres()), [id]: nombre } });
    this.texto.set('');
  }

  protected buscar(e: Event): void {
    this.texto.set((e.target as HTMLInputElement).value);
  }

  protected filtrar(e: Event): void {
    this.soloConFicha.set((e.target as HTMLInputElement).checked);
  }

  private emitir(p: Pesos): void {
    this.cambiar.emit({ propuesta: p, nombres: nombresDe(p, this.nombres()) });
  }
}
