// La presentación del versus (estrategia actual vs nueva) que se armó en «Arma la estrategia»: la guarda el paso 3 y el
// Cierre la usa para «Descargar en PDF». Solo en memoria: al recargar hay que volver a abrir el paso 3.
import { Injectable, signal } from '@angular/core';
import type { Diapositiva } from '../marco/wrapped-portafolio/diapositivas';

@Injectable({ providedIn: 'root' })
export class PresentacionEstrategia {
  readonly diapositivas = signal<readonly Diapositiva[] | null>(null);
}
