import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { LEGAL_RP } from '../../../../data/textos-legales';
import type { RutaRecomendacion } from '../../../../interfaces/recomendacion';
import { AsistenteStore } from '../../../../state/asistente.store';
import { uvtEnPesos, uvtNota } from '../../../../utils/uvt';
import { RpIconoAsistente } from '../../icono/icono';
import { desplazarA } from '../desplazar';

/** Paso 3 · Categorización del inversionista y ruta de vinculación (recomendación profesional o Fast Track) */
@Component({
  selector: 'nc-rp-paso-categorizacion',
  imports: [RpIconoAsistente],
  templateUrl: './categorizacion.html',
  styleUrl: './categorizacion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpPasoCategorizacion {
  protected readonly estado = inject(AsistenteStore);
  protected readonly legal = LEGAL_RP;
  protected readonly definicionProfesional = uvtEnPesos(LEGAL_RP.profDef);
  protected readonly requisitos1 = uvtEnPesos(LEGAL_RP.profReq1);
  protected readonly requisitos2 = uvtEnPesos(LEGAL_RP.profReq2);
  protected readonly notaUvt = uvtNota();

  private readonly seccionRuta = viewChild<ElementRef<HTMLElement>>('seccionRuta');

  protected elegirCategoria(categoria: string): void {
    const primeraVez = !this.estado.categoria();
    this.estado.elegirCategoria(categoria);
    if (primeraVez) desplazarA(this.seccionRuta());
  }

  protected elegirRuta(ruta: RutaRecomendacion): void {
    this.estado.elegirRuta(ruta);
  }
}
