import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  LEYENDA_PERFIL,
  NOMBRE_TIPO_PERFIL,
  TIPOS_PERFIL,
} from '../../logica/portafolios/principales';

/** La leyenda de los puntos de perfil, junto a cada lista que los muestra: «Color según el perfil del portafolio:» */
@Component({
  selector: 'nc-es-leyenda-perfil',
  // &ngsp;: un espacio que Angular no quita, para que el texto (y el lector de pantalla) no junte las palabras
  template: `<p class="lp">
    <span>{{ titulo }}</span>
    @for (t of tipos; track t) {
      &ngsp;<span class="lp-i"
        ><i [class]="'pp pp--' + t" aria-hidden="true"></i>{{ nombres[t] }}</span
      >
    }
  </p>`,
  styleUrl: './leyenda-perfil.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeyendaPerfil {
  protected readonly titulo = LEYENDA_PERFIL;
  protected readonly tipos = TIPOS_PERFIL;
  protected readonly nombres = NOMBRE_TIPO_PERFIL;
}
