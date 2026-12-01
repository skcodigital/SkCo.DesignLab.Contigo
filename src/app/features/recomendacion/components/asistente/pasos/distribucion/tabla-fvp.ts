import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { FilaFondo } from '../../../../data/fondos';
import { AsistenteStore } from '../../../../state/asistente.store';
import { etiquetaCat, idCat, llaveFondo, opcionesCat } from '../../../../utils/fondos';
import { RpAutocompletar } from '../../autocompletar/autocompletar';
import { buscadorCat } from './buscador-cat';

interface FilaFvp {
  llave: string;
  clasificacion: string;
  portafolio: string;
  tipoRenta: string;
  renovable: boolean;
  nombreEspecifico: string;
  porcentaje: string;
}

const PORCENTAJE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });

/**
 * Portafolios del FVP: % editable o, si el cliente aceptó, fijo en verde y ordenado de mayor a menor (mientras se
 * edita no se reordena para que la fila no se mueva al escribir). Los CAT piden su nombre específico.
 */
@Component({
  selector: 'nc-rp-tabla-fvp',
  imports: [RpAutocompletar],
  templateUrl: './tabla-fvp.html',
  styleUrl: './tabla-fvp.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpTablaFvp {
  readonly filasCatalogo = input.required<readonly FilaFondo[]>({ alias: 'filas' });

  protected readonly estado = inject(AsistenteStore);
  protected readonly buscador = buscadorCat;

  protected readonly filas = computed<FilaFvp[]>(() => {
    const fvp = this.estado.fvp();
    const nombres = this.estado.nombresEspecificos();
    const filas = this.filasCatalogo().map((f) => {
      const llave = llaveFondo(f);
      return {
        llave,
        clasificacion: f[0],
        portafolio: f[1],
        tipoRenta: f[2],
        renovable: !!f[3],
        nombreEspecifico: etiquetaCat(opcionesCat(f[1]), nombres[llave]),
        porcentaje: fvp[llave] ?? '',
      };
    });
    return this.estado.bloqueada()
      ? [...filas].sort((a, b) => (parseFloat(b.porcentaje) || 0) - (parseFloat(a.porcentaje) || 0))
      : filas;
  });

  /** `percent` de la tabla de producción: «31.9 %», o «-» si no tiene */
  protected porcentajeFijo(valor: string): string {
    return valor === '' ? '-' : `${PORCENTAJE.format(Number(valor) || 0)} %`;
  }

  protected conPorcentaje(fila: FilaFvp): boolean {
    return parseFloat(fila.porcentaje) > 0;
  }

  protected cambiarPorcentaje(fila: FilaFvp, valor: string): void {
    this.estado.cambiarPorcentajeFvp(fila.llave, valor);
  }

  protected cambiarNombre(fila: FilaFvp, etiqueta: string): void {
    this.estado.elegirNombreEspecifico(fila.llave, idCat(opcionesCat(fila.portafolio), etiqueta));
  }
}
