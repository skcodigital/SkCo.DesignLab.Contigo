import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TEXTOS } from '../../../constants/textos';
import type { RecomendacionRp, VistaRecomendacion } from '../../../interfaces/recomendacion';
import { filaHistorial, FiltroPeriodo, OPCIONES_PERIODO } from '../../../utils/detalle-historial';
import { RpIcono } from '../../comunes/icono/icono';
import { RpVacio } from '../../comunes/vacio/vacio';

/**
 * Columna «Historial de recomendaciones»: filtro por periodo, las tarjetas (fecha desde la ficha o nombre del futuro
 * cliente desde el menú, folio, estado y decisión), «sin resultados» del buscador (menú) o «Nueva recomendación»
 * (ficha).
 */
@Component({
  selector: 'nc-rp-lista',
  imports: [RpIcono, RpVacio],
  templateUrl: './lista.html',
  styleUrl: './lista.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpLista {
  readonly vista = input.required<VistaRecomendacion>();
  /** Las que se ven (ya filtradas y ordenadas) */
  readonly items = input.required<readonly RecomendacionRp[]>();
  /** Si hay alguna en el historial, sin filtros (muestra el filtro por periodo) */
  readonly hayHistorial = input(false);
  readonly periodo = input<FiltroPeriodo>('all');
  readonly termino = input('');
  readonly seleccionadaId = input<string | null>(null);

  /** Menú: pestañas bajo el título (clientes nuevos / aprobaciones pendientes); vacío en la ficha */
  readonly pestanas = input<readonly { id: 'nuevos' | 'pendientes'; etiqueta: string; n: number }[]>([]);
  readonly pestana = input<'nuevos' | 'pendientes'>('nuevos');
  readonly cambiarPestana = output<'nuevos' | 'pendientes'>();
  readonly cambiarPeriodo = output<FiltroPeriodo>();
  readonly seleccionar = output<string>();
  readonly limpiarBusqueda = output<void>();
  readonly nueva = output<void>();

  protected readonly opciones = OPCIONES_PERIODO;
  protected readonly filas = computed(() =>
    this.items().map((r) => ({
      ...filaHistorial(r, this.vista()),
      // En el menú: las de clientes existentes vienen de la ficha del cliente
      deFicha: this.vista() === 'asesor' && r.clienteSkandia,
    })),
  );
  protected readonly tituloSinResultados = computed(() => TEXTOS.sinResultados(this.termino()));

  protected alCambiarPeriodo(e: Event): void {
    this.cambiarPeriodo.emit((e.target as HTMLSelectElement).value as FiltroPeriodo);
  }

  protected alTeclear(e: Event, id: string): void {
    e.preventDefault();
    this.seleccionar.emit(id);
  }
}
