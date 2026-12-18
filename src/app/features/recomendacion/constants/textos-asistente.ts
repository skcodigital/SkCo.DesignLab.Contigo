// Textos que arma el TS del asistente de recomendación profesional (los de producción).

export const TEXTOS_ASISTENTE = {
  pasos: [
    'Identificación',
    'Encuesta de perfil',
    'Categorización',
    'Recomendación profesional',
    'Distribución y requisitos',
  ],
  avisos: {
    borrador: 'Progreso guardado como borrador.',
    cambiosGuardados: 'Guardamos tus cambios. La recomendación sigue pendiente de aprobación.',
    finalizada: 'Recomendación guardada y finalizada correctamente.',
    aprobada: 'Recomendación aprobada correctamente.',
    enviada: (asesor: string) => `Enviamos la recomendación a ${asesor} para su aprobación.`,
    aprobadaConCambios: 'Guardamos tus cambios y la recomendación quedó aprobada.',
    pasosConErrores: (pasos: string) =>
      `Hay errores en el o los pasos: ${pasos}. Corrígelos para poder finalizar la recomendación.`,
  },
  exito: {
    enviada: (asesor: string) => ({
      titulo: '¡Recomendación enviada!',
      descripcion: `${asesor} la recibió para revisarla y aprobarla. Mientras tanto la verás como «Pendiente de aprobación» en el historial.`,
    }),
    aprobada: (conCambios: boolean) => ({
      titulo: '¡Recomendación aprobada!',
      descripcion: conCambios
        ? 'Guardamos los cambios que hiciste y la recomendación quedó aprobada y finalizada, lista para radicar.'
        : 'La recomendación quedó aprobada y finalizada, lista para radicar.',
    }),
    entendido: 'Entendido',
  },
  confirmaciones: {
    descartar: {
      titulo: '¿Salir sin guardar?',
      descripcion: 'Vas a perder la información que ya ingresaste en esta recomendación.',
      seguir: 'Seguir editando',
      confirmar: 'Salir sin guardar',
    },
    finalizar: {
      titulo: '¿Finalizar la recomendación?',
      descripcion: 'Se guardará la recomendación y no podrás editarla después de finalizar.',
      seguir: 'Seguir editando',
      confirmar: 'Guardar y finalizar',
    },
    descartarCambios: {
      titulo: '¿Salir sin guardar los cambios?',
      descripcion: 'Vas a perder los ajustes que hiciste en esta recomendación. Seguirá pendiente de aprobación.',
      seguir: 'Seguir revisando',
      confirmar: 'Salir sin guardar',
    },
    enviar: (asesor: string) => ({
      titulo: '¿Enviar la recomendación a aprobación?',
      descripcion: `${asesor} la recibirá para revisarla y aprobarla. Mientras tanto quedará pendiente de aprobación.`,
      seguir: 'Seguir editando',
      confirmar: 'Enviar a aprobación',
    }),
    aprobar: {
      titulo: '¿Aprobar la recomendación?',
      descripcion: 'La recomendación quedará aprobada y finalizada, lista para radicar.',
      seguir: 'Seguir revisando',
      confirmar: 'Aprobar recomendación',
    },
  },
  campos: {
    obligatorio: 'Este campo es obligatorio.',
    correoInvalido: 'El correo ingresado no tiene un formato válido.',
  },
  validaciones: {
    identificacion: {
      advisorName: 'Nombre del asesor',
      advisorDocNumber: 'Cédula del asesor',
      advisorQuality: 'Calidad en la que actúa',
      advisorLinkType: 'Tipo de vinculación con Skandia',
      advisorAmvCertification: 'Certificación AMV',
      clientFirstName: 'Nombre o razón social del cliente',
      clientDocType: 'Tipo de identificación',
      clientDocNumber: 'Número de identificación',
      fillDate: 'Fecha de diligenciamiento',
      fpEmail: 'Correo del Financial Planner (FP)',
      clientEmail: 'Correo del cliente',
    },
    apellidos: 'Apellidos del cliente',
    ciudad: 'Ciudad',
    ciudadInvalida: 'Ciudad: selecciona un municipio válido de la lista',
    correoFp: 'Correo del FP',
    correoCliente: 'Correo del cliente',
    correoOperativa: 'Correo de la operativa',
    formatoCorreo: (campo: string) => `${campo}: formato de correo no válido`,
    soloNumeros: (campo: string) => `${campo}: solo se permiten números`,
    amvVigente: 'La certificación AMV debe estar vigente (Art. 2.40.1.1.1)',
    clienteExistente: 'Este documento es de un cliente de Skandia: crea su recomendación desde la ficha del cliente',
    encuesta: 'La encuesta de perfil debe estar completa',
    ruta: 'Ruta de vinculación (recomendación profesional o simple masivo)',
    categoria: 'Categorización del inversionista',
    plazo: 'Plazo de la inversión',
    objetivo: 'Objetivo de la inversión',
    decision: 'Decisión del cliente',
    sinProductos:
      'Debe existir al menos un producto seleccionado (portafolio del FVP con porcentaje o producto de Fiduciaria marcado para vincular)',
    porClasificar: "Clasificar los productos ingresados en 'Otro'",
    soloSimplesMasivos: 'La ruta Fast Track solo admite productos simples masivos',
    nombreEspecifico: (producto: string) => `Indica el nombre específico de ${producto}`,
    analisisIntegral: (campo: string) => `Análisis integral (C.E. 014/25): ${campo}`,
    justificacion: 'Justificación del asesor certificado',
    suma100: (suma: number) =>
      `La distribución de portafolios con porcentaje (FVP y «Otros») debe sumar exactamente 100% (suma ${suma}%)`,
    requisitos: (productos: string) =>
      `Confirmar (marcar) los requisitos documentales de: ${productos}`,
  },
  desajustes: {
    prudente: 'El perfil resultante es Prudente y se están seleccionando productos complejos.',
    sinPerdidas: 'Se registró que el cliente no puede asumir pérdidas.',
    concentracion:
      'Capacidad de pérdida limitada con una concentración superior al 50% del patrimonio.',
    obligaciones:
      'La inversión compromete recursos necesarios para obligaciones corrientes (menos de 2 años).',
    noAdecuada: 'El asesor valoró que la estructura riesgo-retorno no es adecuada para el cliente.',
  },
  requisitos: {
    prospectoFvp: 'Prospecto del portafolio, diligenciado y firmado',
    prospecto: 'Prospecto del producto, diligenciado y firmado',
    reglamentoFiduciaria:
      'Reglamento del fondo, entregado para conocimiento del cliente (no requiere firma)',
    reglamentoOtro:
      'Reglamento, cuando corresponda, entregado para conocimiento del cliente (no requiere firma)',
    verProspecto: 'Ver prospecto',
  },
  uvt: {
    nota: (anio: number, valor: string) =>
      `Valores calculados con la UVT ${anio} (${valor}). Los umbrales están definidos en UVT; su equivalente en pesos se actualiza cada año.`,
    enPesos: (valor: string) => `UVT, es decir unos ${valor} COP`,
  },
  alcanceBloqueado:
    'El cliente aceptó una recomendación con Fondo Voluntario de Pensión; no se puede excluir de la distribución.',
} as const;
