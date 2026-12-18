/** Textos que arma el TS del Centro de novedades y del módulo «Lo nuevo en Contigo» de Inicio. */
export const TEXTOS = {
  estado: { vista: 'Vista', sinVer: 'Sin ver' },
  paso: (n: number, total: number) => `Paso ${n} de ${total}`,
  verGuia: (pasos: number) => `Ver guía · ${pasos} pasos`,
  vistasAria: (n: number, total: number) => `Viste ${n} de ${total} novedades de esta semana`,
  vacio: (filtro: string) => `No hay novedades de tipo «${filtro}» en estas semanas.`,
  avisos: {
    marcada: 'Listo, la marcamos como vista.',
    utilSi: 'Gracias por contarnos. Nos ayuda a hacer mejores guías.',
    utilNo: 'Gracias. Revisaremos esta guía para que sea más clara.',
  },
} as const;
