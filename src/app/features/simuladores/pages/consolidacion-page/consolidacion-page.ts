import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { CONDICIONES, DEUDAS_INICIALES, TASA_SKANDIA } from '@features/simuladores/data/consolidacion.mock';
import {
  cuotaMensual,
  Deuda,
  interesesTotales,
  leerMonto,
  leerTasa,
  participacion,
  pesos,
  porcentaje,
  resumirDeudas,
} from '@features/simuladores/utils/consolidacion';

type Campo = 'nombre' | 'monto' | 'tasa' | 'plazo';

/**
 * Simulador de Consolidación de deuda (Comercial → Simuladores): compara las deudas actuales del cliente
 * contra un crédito único en Skandia. Réplica de staging de Contigo; los resultados se recalculan al escribir.
 */
@Component({
  selector: 'nc-consolidacion-page',
  imports: [RouterLink],
  templateUrl: './consolidacion-page.html',
  styleUrl: './consolidacion-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsolidacionPage {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly rutaSimuladores = `/${RUTAS.simuladores}`;
  protected readonly condiciones = CONDICIONES;

  protected readonly deudas = signal<readonly Deuda[]>(DEUDAS_INICIALES);
  protected readonly tasaSkandia = signal(TASA_SKANDIA);
  /** Condiciones de uso: se aceptan con «Entendido» cada vez que se entra al simulador. */
  protected readonly avisoAbierto = signal(true);

  protected readonly resumen = computed(() => resumirDeudas(this.deudas()));
  protected readonly filas = computed(() => {
    const total = this.resumen().montoTotal;
    return this.deudas().map((d) => ({
      ...d,
      parte: porcentaje(participacion(d.monto, total)),
      cuota: pesos(cuotaMensual(d.monto, d.tasa, d.plazo)),
      intereses: pesos(interesesTotales(d.monto, d.tasa, d.plazo)),
    }));
  });

  protected readonly pesos = pesos;
  protected readonly porcentaje = porcentaje;
  protected readonly entero = Math.round;

  private readonly entendido = viewChild<ElementRef<HTMLButtonElement>>('entendido');
  private siguienteId = DEUDAS_INICIALES.length + 1;

  constructor() {
    afterNextRender(() => this.entendido()?.nativeElement.focus());
  }

  protected cerrarAviso(): void {
    this.avisoAbierto.set(false);
    this.host.nativeElement.querySelector<HTMLElement>('h1')?.focus();
  }

  /** La modal solo se cierra con «Entendido»: Tab se queda en el botón. */
  protected retenerFoco(e: KeyboardEvent): void {
    if (e.key === 'Tab') {
      e.preventDefault();
      this.entendido()?.nativeElement.focus();
    }
  }

  protected cambiar(id: number, campo: Campo, e: Event): void {
    const el = e.target as HTMLInputElement;
    let valor: string | number = el.value;
    if (campo === 'monto') {
      valor = leerMonto(el.value);
      el.value = valor ? pesos(valor) : '';
    } else if (campo === 'tasa') {
      valor = leerTasa(el.value);
    } else if (campo === 'plazo') {
      el.value = el.value.replace(/\D/g, '');
      valor = Number(el.value) || 0;
    }
    this.deudas.update((ds) => ds.map((d) => (d.id === id ? { ...d, [campo]: valor } : d)));
  }

  protected cambiarTasaSkandia(e: Event): void {
    this.tasaSkandia.set(leerTasa((e.target as HTMLInputElement).value));
  }

  protected agregar(): void {
    const id = this.siguienteId++;
    this.deudas.update((ds) => [...ds, { id, nombre: '', monto: 0, tasa: 0, plazo: 0 }]);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>(`#cd-nombre-${id}`)?.focus());
  }

  protected eliminar(id: number): void {
    this.deudas.update((ds) => ds.filter((d) => d.id !== id));
    this.host.nativeElement.querySelector<HTMLElement>('.cd-agregar')?.focus();
  }

  /** Tasa con coma decimal para mostrar en el campo: 16.79 → «16,79». */
  protected tasaTexto(t: number): string {
    return t ? String(t).replace('.', ',') : '';
  }
}
