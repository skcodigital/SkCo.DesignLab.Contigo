import { computed, Injectable, signal } from '@angular/core';
import { GUIONES_SESION, type JourneyGrabado } from '../data/guion-sesion.mock';
import {
  resumenDe,
  segmentosHasta,
  type Compartir,
  type ModoGrabacion,
  type ResumenSesion,
  type Segmento,
} from '../utils/sesion-grabada';

/** En qué va la grabación de una conversación */
export type FaseGrabacion =
  'inactiva' | 'pidiendo-permisos' | 'grabando' | 'en-pausa' | 'terminando' | 'detenida';

/** El resumen con IA: sin pedir, pidiéndose o listo (vigente si no se transcribió nada después) */
export type EstadoResumen =
  | { estado: 'sin-pedir' }
  | { estado: 'pidiendo' }
  | { estado: 'listo'; datos: ResumenSesion; vigente: boolean };

/** Lo que se le avisa al asesor junto al control */
export type AvisoGrabacion = 'detenida-al-salir';

export interface SesionGrabada {
  fase: FaseGrabacion;
  modo: ModoGrabacion | null;
  /** En una reunión virtual, qué compartió el asesor: la pestaña (navegador) o la pantalla (app de Teams) */
  compartir: Compartir | null;
  /** Tiempo grabado (sin las pausas) */
  ms: number;
  segmentos: readonly Segmento[];
  resumen: EstadoResumen;
  aviso: AvisoGrabacion | null;
}

const VACIA: SesionGrabada = {
  fase: 'inactiva',
  modo: null,
  compartir: null,
  ms: 0,
  segmentos: [],
  resumen: { estado: 'sin-pedir' },
  aviso: null,
};

/** Grabando, en pausa o esperando permisos: la grabación sigue abierta */
export const enCurso = (f: FaseGrabacion) =>
  f === 'grabando' || f === 'en-pausa' || f === 'pidiendo-permisos';

/** La clave de la grabación de una conversación: el journey y la conversación («estrategia:2») */
export const claveSesion = (journey: JourneyGrabado, conversacion: string | number) =>
  `${journey}:${conversacion}`;
const journeyDe = (clave: string): JourneyGrabado =>
  clave.startsWith('retiro:') ? 'retiro' : 'estrategia';

/**
 * «Grabar sesión» del DesignLab: la grabación ficticia de cada conversación (data/guion-sesion.mock.ts), como en el
 * laboratorio de Lovable vive solo en la memoria de esta pestaña (se borra al recargar) y sobrevive al cerrar el journey
 * para que el Cierre ponga su resumen en el correo. Una sola grabación a la vez. Los tiempos de la ficción (permisos,
 * terminar de transcribir, resumir) los lleva el control (components/grabar-sesion). Cero I/O.
 */
@Injectable({ providedIn: 'root' })
export class SesionGrabadaStore {
  private readonly _sesiones = signal<ReadonlyMap<string, SesionGrabada>>(new Map());

  /** La conversación que se está grabando, si hay una */
  readonly grabando = computed(
    () => [...this._sesiones()].find(([, s]) => enCurso(s.fase))?.[0] ?? null,
  );

  de(clave: string): SesionGrabada {
    return this._sesiones().get(clave) ?? VACIA;
  }

  /** Se está grabando otra conversación: hay que detenerla antes de empezar esta */
  grabandoOtra(clave: string): boolean {
    const g = this.grabando();
    return g !== null && g !== clave;
  }

  /** El resumen con IA para el correo al cliente, si se pidió */
  resumenPara(clave: string): ResumenSesion | null {
    const r = this.de(clave).resumen;
    return r.estado === 'listo' ? r.datos : null;
  }

  /**
   * Empieza o sigue grabando (con el modo y lo compartido que ya tenía si hay transcripción); false si se graba otra. En
   * una reunión virtual, `compartir` dice qué abre la ventana del navegador: la pestaña (por defecto) o la pantalla.
   */
  empezar(clave: string, modo: ModoGrabacion, compartir: Compartir = 'pestana'): boolean {
    if (this.grabandoOtra(clave)) return false;
    this.cambiar(clave, (s) => {
      const sigue = s.segmentos.length > 0 && s.modo !== null;
      const m = sigue && s.modo ? s.modo : modo;
      return {
        ...s,
        fase: 'pidiendo-permisos',
        modo: m,
        compartir: m === 'virtual' ? (sigue ? (s.compartir ?? compartir) : compartir) : null,
        aviso: null,
      };
    });
    return true;
  }

  /** El navegador dio los permisos: empieza a correr el tiempo */
  permisos(clave: string): void {
    this.cambiar(clave, (s) => (s.fase === 'pidiendo-permisos' ? { ...s, fase: 'grabando' } : s));
  }

  /** Corre el tiempo grabado; lo que «se dijo» entra a la transcripción por partes */
  tic(clave: string, dms: number): void {
    this.cambiar(clave, (s) =>
      s.fase === 'grabando' ? this.conTiempo(clave, s, s.ms + Math.max(0, dms)) : s,
    );
  }

  pausar(clave: string): void {
    this.cambiar(clave, (s) => (s.fase === 'grabando' ? { ...s, fase: 'en-pausa' } : s));
  }

  reanudar(clave: string): void {
    this.cambiar(clave, (s) => (s.fase === 'en-pausa' ? { ...s, fase: 'grabando' } : s));
  }

  /** Detiene: queda «transcribiendo lo que falta» hasta terminar */
  detener(clave: string): void {
    this.cambiar(clave, (s) => (enCurso(s.fase) ? { ...s, fase: 'terminando' } : s));
  }

  /** Termina de transcribir: entra también la parte que se estaba diciendo */
  terminar(clave: string): void {
    this.cambiar(clave, (s) => (s.fase === 'terminando' ? this.cerrada(clave, s) : s));
  }

  /** Al salir del journey se detiene la grabación; lo transcrito se conserva y se avisa */
  detenerAlSalir(clave: string): void {
    this.cambiar(clave, (s) => {
      if (s.fase === 'terminando') return this.cerrada(clave, s);
      if (!enCurso(s.fase)) return s;
      const c = this.cerrada(clave, s);
      return c.segmentos.length ? { ...c, aviso: 'detenida-al-salir' } : c;
    });
  }

  /** Pide el resumen con IA: con algo transcrito y sin grabar */
  pedirResumen(clave: string): void {
    this.cambiar(clave, (s) =>
      s.segmentos.length &&
      s.fase !== 'grabando' &&
      s.fase !== 'pidiendo-permisos' &&
      s.fase !== 'terminando'
        ? { ...s, resumen: { estado: 'pidiendo' } }
        : s,
    );
  }

  /** Llega el resumen: solo con lo que ya se transcribió */
  resumenListo(clave: string): void {
    this.cambiar(clave, (s) =>
      s.resumen.estado === 'pidiendo'
        ? {
            ...s,
            resumen: {
              estado: 'listo',
              datos: resumenDe(GUIONES_SESION[journeyDe(clave)], s.segmentos),
              vigente: true,
            },
          }
        : s,
    );
  }

  cerrarAviso(clave: string): void {
    this.cambiar(clave, (s) => (s.aviso ? { ...s, aviso: null } : s));
  }

  /** Borra la transcripción y el resumen (no mientras se graba) */
  borrar(clave: string): void {
    if (enCurso(this.de(clave).fase)) return;
    const m = new Map(this._sesiones());
    if (m.delete(clave)) this._sesiones.set(m);
  }

  private cerrada(clave: string, s: SesionGrabada): SesionGrabada {
    const c = this.conTiempo(clave, s, s.ms, true);
    return { ...c, fase: c.segmentos.length ? 'detenida' : 'inactiva' };
  }

  /** Con el tiempo grabado: las partes nunca se pierden y, si entra una nueva, el resumen deja de estar al día */
  private conTiempo(
    clave: string,
    s: SesionGrabada,
    ms: number,
    conLaUltima = false,
  ): SesionGrabada {
    const nuevos = segmentosHasta(
      GUIONES_SESION[journeyDe(clave)],
      ms,
      s.modo ?? 'presencial',
      conLaUltima,
    );
    const segmentos = nuevos.length > s.segmentos.length ? nuevos : s.segmentos;
    const resumen: EstadoResumen =
      s.resumen.estado === 'listo' && segmentos !== s.segmentos
        ? { ...s.resumen, vigente: false }
        : s.resumen;
    return { ...s, ms, segmentos, resumen };
  }

  private cambiar(clave: string, f: (s: SesionGrabada) => SesionGrabada): void {
    const antes = this.de(clave);
    const despues = f(antes);
    if (despues === antes) return;
    this._sesiones.set(new Map(this._sesiones()).set(clave, despues));
  }
}
