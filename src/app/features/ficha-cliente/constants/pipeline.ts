import { InjectionToken } from '@angular/core';
import { FuncionEnContigo } from '../interfaces/pipeline';

/** Día en que Pipeline deja de estar disponible: se adelantó al 15 de diciembre de 2026 por la coyuntura de ciberseguridad. */
export const FECHA_APAGADO_PIPELINE = new Date(2026, 11, 15);

/**
 * El canal de ayuda por WhatsApp para las inquietudes del apagado: de martes a viernes de esa semana, de 9:00 a. m. a 5:00 p. m.
 * Enlace real, por decisión de UX (15-dic-2026): reemplaza la sala de Teams; los asesores deben poder escribir desde la modal.
 */
export const REUNION_AYUDA_PIPELINE = {
  desde: new Date(2026, 11, 15),
  hasta: new Date(2026, 11, 18),
  horaInicio: 9,
  horaFin: 17,
  enlace: 'https://api.whatsapp.com/send?phone=5716584102',
} as const;

/** Segundos que la modal pide leer antes de dejar seguir a Pipeline. */
export const ESPERA_PIPELINE_S = 8;

/** Cuánto se resalta la función al llegar a ella desde la modal. */
export const DURACION_GUIA_MS = 4000;

/** Hoy, para la cuenta regresiva del apagado (las pruebas lo reemplazan). */
export const HOY_PIPELINE = new InjectionToken<() => Date>('HOY_PIPELINE', {
  providedIn: 'root',
  factory: () => () => new Date(),
});

/**
 * Lo que los asesores van a buscar a Pipeline y dónde está en Contigo. La ruta y la descripción siguen a producción;
 * `tipos` dice en qué contrato del DesignLab está construida cada una.
 */
export const FUNCIONES_EN_CONTIGO: readonly FuncionEnContigo[] = [
  {
    id: 'movimientos',
    titulo: 'Movimientos',
    descripcion: 'Consulta los aportes, retiros y ajustes del contrato, con su valor bruto y neto.',
    ruta: ['Ficha del contrato', 'Movimientos'],
    seccion: 'movimientos',
    tipos: ['fic'],
  },
  {
    id: 'aportes',
    titulo: 'Detalle de aportes',
    descripcion: 'Mira las unidades de cada aporte y los retiros que lo han afectado.',
    ruta: ['Movimientos', 'Ver detalle del aporte'],
    seccion: 'movimientos',
    tipos: ['fic'],
  },
  {
    id: 'saldos-fechas',
    titulo: 'Saldos a otras fechas',
    descripcion: 'Revisa el saldo y la composición del contrato en una fecha anterior.',
    ruta: ['Composición y saldos', 'Fecha de corte'],
    seccion: 'composicion',
    tipos: ['mf', 'fic'],
  },
  {
    id: 'permanencia',
    titulo: 'Beneficio de permanencia',
    descripcion: 'Conoce cuánto puede retirar tu cliente sin perder el beneficio.',
    ruta: ['Contrato Multifund', 'Beneficio de permanencia'],
    seccion: null,
    tipos: ['mf'],
  },
  {
    id: 'rentabilidades',
    titulo: 'Rentabilidades',
    descripcion: 'Revisa la gráfica de rentabilidades del contrato.',
    ruta: ['Contrato Multifund', 'Comportamiento'],
    seccion: 'comportamiento',
    tipos: ['mf'],
  },
];
