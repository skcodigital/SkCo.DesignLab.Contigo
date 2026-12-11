import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Icono } from '../../../../components/icono/icono';
import { NOMBRE_TIPO_PRODUCTO, tipoProducto } from '../../../logica/estrategia/contratos';
import type { FilaContrato } from '../../../logica/estrategia/parte-cliente';
import { fmtP0 } from '../../../logica/portafolios/analisis-ficha';
import { fmtPesosCorto } from '../../../logica/portafolios/formato';

/** Una fila lista para pintar */
interface FilaVista {
  numero: string;
  nombre: string;
  tipo: string;
  programa: { nombre: string; ayuda: string } | null;
  linea: string;
  seleccionable: boolean;
  marcado: boolean;
  motivo: string | null;
  saldo: string;
  pct: string | null;
  aria: string;
}

/**
 * Lista estándar de los contratos del cliente para avanzar en un journey (SelectorContratos de Wealth Navigator): cada
 * contrato con su producto, su programa, su saldo, su peso en el total y su perfil, y un check para llevarlo a la
 * conversación. Solo se marcan los que el journey puede trabajar (`seleccionable`); los demás se ven con su saldo pero
 * no se marcan.
 */
@Component({
  selector: 'nc-es-selector-contratos',
  imports: [Icono],
  templateUrl: './selector-contratos.html',
  styleUrl: './selector-contratos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectorContratos {
  readonly filas = input.required<readonly FilaContrato[]>();
  readonly marcados = input.required<readonly string[]>();
  readonly soloLectura = input(false);
  readonly titulo = input('Contratos para la conversación');
  /** La nueva selección */
  readonly cambiar = output<string[]>();

  private readonly total = computed(() => this.filas().reduce((t, f) => t + (f.saldo ?? 0), 0));
  private readonly elegidos = computed(() =>
    this.filas().filter((f) => f.seleccionable && this.marcados().includes(f.numero)),
  );
  private readonly marcables = computed(() =>
    this.filas()
      .filter((f) => f.seleccionable)
      .map((f) => f.numero),
  );

  protected readonly totalTexto = computed(() => fmtPesosCorto(this.total()));
  protected readonly resumen = computed(() => {
    const saldo = this.elegidos().reduce((t, f) => t + (f.saldo ?? 0), 0);
    return `${this.elegidos().length} de ${this.marcables().length} · ${fmtPesosCorto(saldo)}`;
  });
  protected readonly todos = computed(() => this.elegidos().length === this.marcables().length);
  protected readonly conBotonTodos = computed(
    () => !this.soloLectura() && this.marcables().length > 1,
  );

  protected readonly vista = computed<FilaVista[]>(() => {
    const total = this.total();
    const marcados = this.marcados();
    return [...this.filas()]
      .sort(
        (a, b) =>
          Number(b.seleccionable) - Number(a.seleccionable) || (b.saldo ?? 0) - (a.saldo ?? 0),
      )
      .map((f) => ({
        numero: f.numero,
        nombre: f.nombre ?? `Contrato ${f.numero}`,
        tipo: NOMBRE_TIPO_PRODUCTO[tipoProducto(f.producto)],
        programa: f.programa ?? null,
        linea: [`${f.producto} ${f.numero}`, f.detalle].filter(Boolean).join(' · '),
        seleccionable: f.seleccionable,
        marcado: f.seleccionable && marcados.includes(f.numero),
        motivo: !f.seleccionable && f.motivo ? f.motivo : null,
        saldo: f.saldo !== null ? fmtPesosCorto(f.saldo) : '—',
        pct: total > 0 && f.saldo ? fmtP0((f.saldo / total) * 100) : null,
        aria: `Llevar a la conversación ${f.nombre ?? `el contrato ${f.numero}`}`,
      }));
  });

  protected alternar(numero: string): void {
    const m = this.marcados();
    this.cambiar.emit(m.includes(numero) ? m.filter((x) => x !== numero) : [...m, numero]);
  }

  protected alternarTodos(): void {
    this.cambiar.emit(this.todos() ? [] : this.marcables());
  }
}
