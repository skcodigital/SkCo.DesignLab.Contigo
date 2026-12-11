import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import {
  familiasDe,
  type ComposicionCliente,
  type Parte,
} from '../../logica/portafolios/composicion-cliente';
import {
  centroDona,
  opacidadDona,
  rellenoDona,
} from '../../logica/portafolios/en-que-esta-invertido';
import { angulosDona, LADO_DONA, rutaTajada } from './sectores-dona';

/** La entrada de la torta (la de recharts: 500 ms con «ease») */
const DURACION = 500;
const ease = (t: number) => {
  // cubic-bezier(0.25, 0.1, 0.25, 1) resuelto por bisección
  const bx = (u: number) => 3 * 0.25 * u * (1 - u) ** 2 + 3 * 0.25 * u * u * (1 - u) + u ** 3;
  const by = (u: number) => 3 * 0.1 * u * (1 - u) ** 2 + 3 * 1 * u * u * (1 - u) + u ** 3;
  let a = 0;
  let b = 1;
  for (let i = 0; i < 20; i++) {
    const m = (a + b) / 2;
    if (bx(m) < t) a = m;
    else b = m;
  }
  return by((a + b) / 2);
};

let siguiente = 0;

interface Tajada {
  parte: Parte;
  d: string;
  relleno: string;
}

/**
 * Torta del total (DonaComposicion de Wealth Navigator): al pasar el cursor, el centro dice la parte; si no, el saldo y
 * las clases agrupadas. La usa también la comparación de Alternativas; `conPesos` en false la deja solo en porcentajes
 * (una distribución de aportes futuros no tiene saldo). En una columna angosta (menos de 13rem) el centro deja solo el
 * total.
 */
@Component({
  selector: 'nc-es-dona-composicion',
  templateUrl: './dona-composicion.html',
  styleUrl: './dona-composicion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DonaComposicion {
  readonly c = input.required<ComposicionCliente>();
  readonly activa = input.required<string | null>();
  readonly conPesos = input(true);
  /** onActiva de WN */
  readonly activar = output<string | null>();

  protected readonly lado = LADO_DONA;
  protected readonly viewBox = `0 0 ${LADO_DONA} ${LADO_DONA}`;
  /** Id de los patrones de esta torta (únicos en la página) */
  protected readonly patron = `es-rayado-${++siguiente}`;

  /** Cada vista se dibuja de nuevo, con su entrada: sus partes no son las mismas de la anterior */
  private readonly dimension = computed(() => this.c().dimension);
  private readonly avance = signal(1);

  protected readonly tajadas = computed<Tajada[]>(() => {
    const partes = this.c().partes;
    const angulos = angulosDona(
      partes.map((p) => p.valor),
      this.avance(),
    );
    return partes.map((parte, i) => ({
      parte,
      d: angulos[i] ? rutaTajada(angulos[i]) : '',
      relleno: rellenoDona(parte, this.patron),
    }));
  });
  protected readonly conRayas = computed(() =>
    this.c().partes.flatMap((p) => (p.rayas ? [{ id: p.id, rayas: p.rayas }] : [])),
  );
  private readonly centro = computed(() =>
    centroDona(this.c(), familiasDe(this.c()), this.activa(), this.conPesos()),
  );
  /** El centro con la parte bajo el cursor */
  protected readonly enParte = computed(() => {
    const x = this.centro();
    return x.tipo === 'parte' ? x : null;
  });
  /** El centro con el total y las clases agrupadas */
  protected readonly enTotal = computed(() => {
    const x = this.centro();
    return x.tipo === 'total' ? x : null;
  });

  protected readonly opacidad = (id: string) => opacidadDona(id, this.activa());

  constructor() {
    // La animación de entrada es un temporizador del navegador: se sincroniza con un effect
    effect((limpiar) => {
      this.dimension();
      if (
        typeof requestAnimationFrame !== 'function' ||
        (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
      ) {
        this.avance.set(1);
        return;
      }
      let id = 0;
      const desde = performance.now();
      const paso = (ahora: number) => {
        const t = Math.min(1, (ahora - desde) / DURACION);
        this.avance.set(ease(t));
        if (t < 1) id = requestAnimationFrame(paso);
      };
      this.avance.set(0);
      id = requestAnimationFrame(paso);
      limpiar(() => cancelAnimationFrame(id));
    });
  }
}
