import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { FilaFondo } from '../../../../data/fondos';
import { AsistenteStore } from '../../../../state/asistente.store';
import { etiquetaCat, idCat, llaveFondo, opcionesCat } from '../../../../utils/fondos';
import { RpAutocompletar } from '../../autocompletar/autocompletar';
import { buscadorCat } from './buscador-cat';

interface FilaFic {
  llave: string;
  clasificacion: string;
  producto: string;
  tipoRenta: string;
  renovable: boolean;
  nombreEspecifico: string;
  vincular: boolean;
}

/** Productos de Fiduciaria: se vinculan con la casilla (por suscripción, sin porcentaje) */
@Component({
  selector: 'nc-rp-tabla-fic',
  imports: [RpAutocompletar],
  templateUrl: './tabla-fic.html',
  styleUrl: './tabla-fic.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpTablaFic {
  readonly filasCatalogo = input.required<readonly FilaFondo[]>({ alias: 'filas' });

  protected readonly estado = inject(AsistenteStore);
  protected readonly buscador = buscadorCat;

  protected readonly filas = computed<FilaFic[]>(() => {
    const fic = this.estado.fic();
    const nombres = this.estado.nombresEspecificos();
    return this.filasCatalogo().map((f) => {
      const llave = llaveFondo(f);
      return {
        llave,
        clasificacion: f[0],
        producto: f[1],
        tipoRenta: f[2],
        renovable: !!f[3],
        nombreEspecifico: etiquetaCat(opcionesCat(f[1]), nombres[llave]),
        vincular: !!fic[llave],
      };
    });
  });

  protected marcar(fila: FilaFic, marcado: boolean): void {
    this.estado.marcarFic(fila.llave, marcado);
  }

  protected cambiarNombre(fila: FilaFic, etiqueta: string): void {
    this.estado.elegirNombreEspecifico(fila.llave, idCat(opcionesCat(fila.producto), etiqueta));
  }
}
