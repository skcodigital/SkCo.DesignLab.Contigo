import { OtroDocumento, TarjetaDocumento } from '../interfaces/documentos';

export const TARJETAS_DOCUMENTOS: readonly TarjetaDocumento[] = [
  { id: 'certificados', titulo: 'Generar certificados', imagen: 'assets/doc-generar-certificados.svg', ancho: 49.38, alto: 50 },
  { id: 'extractos', titulo: 'Generar extractos', imagen: 'assets/doc-generar-extractos.svg', ancho: 55, alto: 50 },
  { id: 'tributario', titulo: 'Certificado tributario', imagen: 'assets/doc-cert-tributario.svg', ancho: 53.98, alto: 50 },
  {
    id: 'recomendacion',
    titulo: 'Recomendación profesional',
    imagen: 'assets/doc-recomendacion-profesional.svg',
    ancho: 53.98,
    alto: 55.95,
    etiqueta: 'Beta',
  },
  { id: 'carta-4x1000', titulo: 'Carta 4 x 1000', imagen: 'assets/doc-carta-4x1000.svg', ancho: 53.98, alto: 50.32, etiqueta: '¡Nuevo!' },
];

/** Documentos ya generados del cliente (ficticios). */
export const OTROS_DOCUMENTOS: readonly OtroDocumento[] = [
  { nombre: 'Historia Laboral', fecha: 'Enero 2026' },
  { nombre: 'Estado de cuenta_Seguro360000227915', fecha: 'Enero 2026' },
];
