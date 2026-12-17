/** Título con una parte resaltada: `Herramientas para que llegues <span>más lejos</span>`. */
export interface TituloResaltado {
  antes: string;
  resaltado: string;
  despues: string;
}

export type IconoChip =
  | 'decisiones'
  | 'clientes'
  | 'crecimiento'
  | 'metas'
  | 'desempeno'
  | 'participes'
  | 'consolidado'
  | 'nit'
  | 'journeys'
  | 'momentos'
  | 'conversaciones'
  | 'historial'
  | 'movimientos'
  | 'aportes'
  | 'saldos-fechas'
  | 'rentabilidades'
  | 'productos'
  | 'mas';

export interface ChipSlide {
  icono: IconoChip;
  texto: string;
}

/** Diapositiva del carrusel del panel derecho. */
/** Íconos que rodean a SAMI en el panel derecho */
export type DecorSami = 'general' | 'pipeline';

export interface LoginSlide {
  /** Íconos alrededor de SAMI (por defecto, los generales) */
  decor?: DecorSami;
  /** Pastilla con calendario y cuenta regresiva en lugar de la frase superior (como la modal de Pipeline) */
  fecha?: { texto: string; hasta: Date };
  /** Alerta azul (informativa) debajo del texto */
  nota?: string;
  eyebrow: string;
  titulo: TituloResaltado;
  texto: string;
  chips: readonly ChipSlide[];
  /** Ayuda por WhatsApp (como en la modal de Pipeline) */
  ayuda?: { titulo: string; boton: string; aria: string; enlace: string };
}

/** Novedad del banner móvil. */
export interface NovedadMini {
  eyebrow: string;
  titulo: TituloResaltado;
  /** Alerta azul (informativa) debajo del título, como en el carrusel de escritorio */
  nota?: string;
}

export type ReglaClave = 'len' | 'may' | 'min' | 'num' | 'sim' | 'igual';

export interface ReglaClaveVista {
  id: ReglaClave;
  texto: string;
}
