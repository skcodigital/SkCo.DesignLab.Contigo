/** Tarjeta de «Extractos y certificados» (pestaña Documentos de la ficha). */
export interface TarjetaDocumento {
  readonly id: 'certificados' | 'extractos' | 'tributario' | 'recomendacion' | 'carta-4x1000';
  readonly titulo: string;
  /** Ilustración en `public/assets`. */
  readonly imagen: string;
  readonly ancho: number;
  readonly alto: number;
  /** Etiqueta azul en la esquina («Beta», «¡Nuevo!»). */
  readonly etiqueta?: string;
}

/** Documento ya generado (lista «Otros documentos»). */
export interface OtroDocumento {
  readonly nombre: string;
  readonly fecha: string;
}
