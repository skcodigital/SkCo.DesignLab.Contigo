import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { COLUMNAS, ColumnaVista, IdColumna } from '@features/mis-clientes/data/columnas';

const TITULOS = new Map(COLUMNAS.map((c) => [c.id, c.titulo]));

/** Panel «Columnas»: el asesor elige qué columnas ver y en qué orden. */
@Component({
  selector: 'nc-columnas-panel',
  templateUrl: './columnas-panel.html',
  styleUrl: './columnas-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'dialog',
    'aria-labelledby': 'cp-t',
    '(document:keydown.escape)': 'cerrar.emit()',
  },
})
export class ColumnasPanel {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly columnas = input.required<readonly ColumnaVista[]>();
  readonly alternar = output<IdColumna>();
  readonly mover = output<{ id: IdColumna; paso: -1 | 1 }>();
  readonly todas = output<void>();
  readonly restablecer = output<void>();
  readonly cerrar = output<void>();

  protected readonly visibles = computed(() => this.columnas().filter((c) => c.visible).length);
  protected readonly total = COLUMNAS.length;

  constructor() {
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLInputElement>('input')?.focus());
  }

  protected titulo(id: IdColumna): string {
    return TITULOS.get(id) ?? id;
  }

  /** Mueve y deja el foco en el mismo botón (la fila cambia de lugar). */
  protected moverYEnfocar(id: IdColumna, paso: -1 | 1): void {
    this.mover.emit({ id, paso });
    setTimeout(() => {
      const boton = this.host.nativeElement.querySelector<HTMLButtonElement>(`[data-mover="${id}${paso}"]`);
      (boton && !boton.disabled ? boton : this.host.nativeElement.querySelector<HTMLInputElement>(`#cp-${id}`))?.focus();
    });
  }
}
