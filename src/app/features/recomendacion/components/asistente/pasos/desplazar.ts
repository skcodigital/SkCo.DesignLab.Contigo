import type { ElementRef } from '@angular/core';

/** Lleva la vista, con desplazamiento suave, a una sección del paso (en el siguiente cuadro, ya pintada) */
export function desplazarA(destino: ElementRef<HTMLElement> | undefined): void {
  if (!destino) return;
  requestAnimationFrame(() =>
    destino.nativeElement.scrollIntoView?.({ behavior: 'smooth', block: 'start' }),
  );
}
