import { TEXTOS_ASISTENTE } from '../constants/textos-asistente';
import { FONDOS_FIC, FONDOS_FVP } from '../data/fondos';
import type { ObjetivoInversion, PerfilRiesgo, PlazoInversion } from '../data/inversion';
import { CAMPOS_ANALISIS_INTEGRAL } from '../data/textos-legales';
import type {
  DecisionAsistente,
  IdentificacionRp,
  RutaRecomendacion,
} from '../interfaces/recomendacion';
import {
  clasificacionDerivada,
  desajustes,
  fvpEnAlcance,
  hayComplejos,
  hayPool,
  otrosEnAlcance,
  seleccionados,
  sumaDistribucion,
} from './categorizacion';
import type { SeleccionDistribucion } from './categorizacion';
import { nombresRenovables, requisitosDe } from './fondos';
import { esCiudadValida } from './municipios';
import { esFastTrack } from './ruta';

/** Un pendiente del asistente: el paso (0-4) donde está y su mensaje */
export interface ErrorValidacion {
  paso: number;
  mensaje: string;
}

/** Lo que se valida (ya resuelto por el estado del asistente) */
export interface EntradaValidacion {
  /** La llena la operativa: su correo para la evidencia es obligatorio */
  operativa?: boolean;
  /** Desde el menú: el documento es de un cliente que ya está en Skandia (su recomendación se crea en la ficha) */
  clienteExistente?: boolean;
  esPJ: boolean;
  ruta: RutaRecomendacion | '';
  identificacion: IdentificacionRp;
  encuestaCompleta: boolean;
  perfil: PerfilRiesgo | null;
  categoria: string;
  plazo: PlazoInversion | '';
  objetivo: ObjetivoInversion | '';
  decision: DecisionAsistente | '';
  distribucion: SeleccionDistribucion & {
    nombresEspecificos: Record<string, string>;
    analisisIntegral: Record<string, string>;
    justificacion: string;
    requisitos: Record<string, boolean>;
  };
}

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const esCorreoValido = (valor: string): boolean => CORREO.test(valor.trim());

const V = TEXTOS_ASISTENTE.validaciones;

/** Ya tiene su propio aviso junto a las tablas: el resumen final no lo repite */
export const MENSAJE_SIN_PRODUCTOS = V.sinProductos;

const OBLIGATORIOS_IDENTIFICACION = Object.entries(V.identificacion) as [
  keyof IdentificacionRp,
  string,
][];

const RENOVABLES = nombresRenovables([...FONDOS_FVP, ...FONDOS_FIC]);

function validarIdentificacion(
  e: EntradaValidacion,
  agregar: (paso: number, mensaje: string) => void,
): void {
  const id = e.identificacion;
  const texto = (campo: keyof IdentificacionRp) => String(id[campo] ?? '').trim();

  OBLIGATORIOS_IDENTIFICACION.forEach(([campo, etiqueta]) => {
    if (!texto(campo)) agregar(0, etiqueta);
  });
  if (e.operativa && !texto('operativeEmail')) agregar(0, V.correoOperativa);
  if (!e.esPJ && !texto('clientLastName')) agregar(0, V.apellidos);
  if (!esCiudadValida(id.city)) agregar(0, texto('city') ? V.ciudadInvalida : V.ciudad);
  (
    [
      ['fpEmail', V.correoFp],
      ['clientEmail', V.correoCliente],
      // Opcional: solo se valida el formato si se escribió
      ['operativeEmail', V.correoOperativa],
    ] as const
  ).forEach(([campo, etiqueta]) => {
    if (texto(campo) && !esCorreoValido(texto(campo))) agregar(0, V.formatoCorreo(etiqueta));
  });
  (
    [
      ['clientDocNumber', V.identificacion.clientDocNumber],
      ['advisorDocNumber', V.identificacion.advisorDocNumber],
    ] as const
  ).forEach(([campo, etiqueta]) => {
    if (texto(campo) && !/^\d+$/.test(texto(campo))) agregar(0, V.soloNumeros(etiqueta));
  });
  if (id.advisorAmvCertification === 'No Vigente') agregar(0, V.amvVigente);
  if (e.clienteExistente) agregar(0, V.clienteExistente);
}

function validarDistribucion(
  e: EntradaValidacion,
  agregar: (paso: number, mensaje: string) => void,
): void {
  const d = e.distribucion;
  const items = seleccionados(d, e.esPJ);
  const clasificacion = clasificacionDerivada(items);
  const bloqueada = e.decision === 'accepted';

  if (!items.length) agregar(4, MENSAJE_SIN_PRODUCTOS);
  if (clasificacion === 'Por clasificar') agregar(4, V.porClasificar);
  if (esFastTrack(e.ruta || 'Normal') && items.length && clasificacion !== 'Simple masivo') {
    agregar(4, V.soloSimplesMasivos);
  }
  items.forEach((x) => {
    if (RENOVABLES.has(x.nombre) && !(d.nombresEspecificos[x.nombre] ?? '').trim()) {
      agregar(4, V.nombreEspecifico(x.nombre));
    }
  });
  if (hayComplejos(clasificacion)) {
    CAMPOS_ANALISIS_INTEGRAL.forEach((c) => {
      if (!d.analisisIntegral[c.key]) agregar(4, V.analisisIntegral(c.title));
    });
    // La justificación solo se exige cuando hay alertas de desajuste (el campo solo se muestra en ese caso)
    if (desajustes(e.perfil, d.analisisIntegral).length && !d.justificacion.trim())
      agregar(4, V.justificacion);
  }

  const fvp = fvpEnAlcance(d.alcance, d.fvp);
  const otros = otrosEnAlcance(d.alcance, d.otros);
  const suma = sumaDistribucion(fvp, otros);
  if (hayPool(fvp, otros) && suma !== 100) agregar(4, V.suma100(suma));

  const pendientes = new Set<string>();
  items.forEach((x) => {
    if (bloqueada && x.linea === 'FVP') return;
    requisitosDe(x.linea, x.nombre).forEach((r) => {
      if (!d.requisitos[`${x.nombre}::${r}`]) pendientes.add(x.nombre);
    });
  });
  if (pendientes.size) agregar(4, V.requisitos([...pendientes].join(', ')));
}

/** Todos los pendientes del asistente, en el orden de los pasos (como `validateWizard` de producción) */
export function validarAsistente(e: EntradaValidacion): ErrorValidacion[] {
  const errores: ErrorValidacion[] = [];
  const agregar = (paso: number, mensaje: string) => errores.push({ paso, mensaje });

  validarIdentificacion(e, agregar);

  if (!e.encuestaCompleta) agregar(1, V.encuesta);

  if (!e.ruta) agregar(2, V.ruta);
  if (!e.categoria) agregar(2, V.categoria);

  if (!esFastTrack(e.ruta || 'Normal')) {
    if (!e.esPJ) {
      if (!e.plazo) agregar(3, V.plazo);
      if (!e.objetivo) agregar(3, V.objetivo);
    }
    if (!e.decision) agregar(3, V.decision);
  }

  validarDistribucion(e, agregar);
  return errores;
}
