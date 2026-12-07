import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';
import { Carta4x1000Modal } from '@features/ficha-cliente/components/carta-4x1000-modal/carta-4x1000-modal';
import { OTROS_DOCUMENTOS, TARJETAS_DOCUMENTOS } from '@features/ficha-cliente/data/documentos.mock';
import { TarjetaDocumento } from '@features/ficha-cliente/interfaces/documentos';

/**
 * Pestaña Documentos de la ficha (Figma «Documentos»): extractos y certificados que se pueden generar y, al lado, los
 * documentos ya generados con descarga y envío por WhatsApp o correo. «Recomendación profesional» abre su pestaña y
 * «Carta 4 x 1000» la modal para generar la carta.
 */
@Component({
  selector: 'nc-documentos-panel',
  imports: [Carta4x1000Modal],
  templateUrl: './documentos-panel.html',
  styleUrl: './documentos-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DocumentosPanel {
  /** Pide abrir la pestaña Recomendación profesional. */
  readonly irARecomendacion = output<void>();

  protected readonly tarjetas = TARJETAS_DOCUMENTOS;
  protected readonly otros = OTROS_DOCUMENTOS;

  /** Modal «Generar carta 4x1000». */
  protected readonly cartaAbierta = signal(false);

  protected abrir(t: TarjetaDocumento): void {
    if (t.id === 'recomendacion') this.irARecomendacion.emit();
    else if (t.id === 'carta-4x1000') this.cartaAbierta.set(true);
  }
}
