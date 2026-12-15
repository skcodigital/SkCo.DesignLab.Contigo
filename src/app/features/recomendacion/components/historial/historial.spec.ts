import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvisoStore } from '@core/state/aviso.store';
import type { AperturaAsistente, VistaRecomendacion } from '../../interfaces/recomendacion';
import type { PorcionDona } from '../../utils/detalle-distribucion';
import { RecomendacionStore } from '../../state/recomendacion.store';
import { RpAsistente } from '../asistente/asistente';
import { RpDona } from '../comunes/dona/dona';
import { RpDistribucion } from '../detalle/distribucion/distribucion';
import { RpHistorial } from './historial';

/** Pruebas de humo del historial: qué pinta en cada vista y cómo responde (sin ECharts ni el asistente real). */

@Component({
  selector: 'nc-rp-dona',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class DonaFalsa {
  readonly porciones = input.required<readonly PorcionDona[]>();
}

@Component({
  selector: 'nc-rp-asistente',
  template: '<span class="asistente-falso">{{ apertura().tipo }}</span>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class AsistenteFalso {
  readonly apertura = input.required<AperturaAsistente>();
  readonly vista = input.required<VistaRecomendacion>();
  readonly cerrar = output<{ guardada: boolean }>();
}

function crear(vista: VistaRecomendacion): ComponentFixture<RpHistorial> {
  const f = TestBed.createComponent(RpHistorial);
  f.componentRef.setInput('vista', vista);
  f.detectChanges();
  return f;
}

const raiz = (f: ComponentFixture<unknown>): HTMLElement => f.nativeElement as HTMLElement;
const texto = (el: Element | null): string => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
const todos = (f: ComponentFixture<unknown>, sel: string): HTMLElement[] =>
  Array.from(raiz(f).querySelectorAll<HTMLElement>(sel));
const boton = (f: ComponentFixture<unknown>, sel: string, contiene: string): HTMLButtonElement =>
  todos(f, sel).find((b) => texto(b).includes(contiene)) as HTMLButtonElement;

beforeEach(() => {
  TestBed.overrideComponent(RpDistribucion, {
    remove: { imports: [RpDona] },
    add: { imports: [DonaFalsa] },
  });
  TestBed.overrideComponent(RpHistorial, {
    remove: { imports: [RpAsistente] },
    add: { imports: [AsistenteFalso] },
  });
});

/** Elige la tarjeta del historial que tenga ese folio. */
const elegir = (f: Parameters<typeof raiz>[0], folio: string) => {
  todos(f, '.tarjeta')
    .find((t) => texto(t).includes(folio))!
    .click();
  f.detectChanges();
};

describe('RpHistorial desde la ficha', () => {
  it('pinta el aviso, las del cliente y selecciona la más reciente', () => {
    const f = crear('cliente');
    expect(texto(raiz(f).querySelector('.aviso__titulo'))).toContain(
      'no las que ya están radicadas',
    );
    expect(todos(f, '.tarjeta')).toHaveLength(4);
    // La más reciente (de primeras) es la pendiente de aprobación, con su CTA
    expect(texto(raiz(f).querySelector('.tarjeta.seleccionada'))).toContain('RP-2026-000561');
    expect(texto(raiz(f).querySelector('.tarjeta'))).toContain('Pendiente de aprobación');
    expect(texto(raiz(f).querySelector('nc-rp-detalle .revisar'))).toBe('Revisar y aprobar');
    // La ficha no tiene buscador ni el nombre del cliente en el detalle
    expect(raiz(f).querySelector('.buscador')).toBeNull();
    expect(todos(f, 'nc-rp-detalle .titulo').map(texto)).toEqual([
      'Detalles',
      'Distribución de la inversión',
    ]);
  });

  it('al elegir otra muestra su detalle y su distribución', () => {
    const f = crear('cliente');
    todos(f, '.tarjeta')
      .find((t) => texto(t).includes('RP-2026-000412'))!
      .click();
    f.detectChanges();
    const detalle = texto(raiz(f).querySelector('nc-rp-detalle'));
    expect(detalle).toContain('Folio RP-2026-000412');
    expect(detalle).toContain('PACIENTE');
    expect(todos(f, '.porcion')).toHaveLength(5);
    boton(f, '.ver-mas', 'Ver más').click();
    f.detectChanges();
    expect(todos(f, '.porcion')).toHaveLength(11);
    expect(texto(raiz(f).querySelector('.ver-mas'))).toBe('Ver menos');
    // Editar y eliminar solo en borrador; descargar y correo deshabilitados en borrador
    expect(raiz(f).querySelector('[title="Editar"]')).toBeNull();
    expect((raiz(f).querySelector('[title="Descargar"]') as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  it('elimina un borrador después de confirmar en la modal', () => {
    const f = crear('cliente');
    const avisos = TestBed.inject(AvisoStore);
    elegir(f, 'RP-2026-000530');
    expect((raiz(f).querySelector('[title="Descargar"]') as HTMLButtonElement).disabled).toBe(true);
    (raiz(f).querySelector('[title="Eliminar"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(texto(raiz(f).querySelector('nc-rp-modal-aviso .descripcion'))).toBe(
      'Vas a eliminar el borrador Folio RP-2026-000530. Esta acción no se puede deshacer.',
    );
    boton(f, 'nc-rp-modal-aviso button', 'Eliminar').click();
    f.detectChanges();
    expect(raiz(f).querySelector('nc-rp-modal-aviso')).toBeNull();
    expect(TestBed.inject(RecomendacionStore).detalle('rp-0003')).toBeNull();
    expect(avisos.actual()?.texto).toBe('Recomendación eliminada correctamente.');
    expect(todos(f, '.tarjeta')).toHaveLength(3);
    expect(texto(raiz(f).querySelector('.tarjeta.seleccionada'))).toContain('RP-2026-000561');
  });

  it('«Cancelar» cierra la modal sin eliminar', () => {
    const f = crear('cliente');
    elegir(f, 'RP-2026-000530');
    (raiz(f).querySelector('[title="Eliminar"]') as HTMLButtonElement).click();
    f.detectChanges();
    boton(f, 'nc-rp-modal-aviso button', 'Cancelar').click();
    f.detectChanges();
    expect(raiz(f).querySelector('nc-rp-modal-aviso')).toBeNull();
    expect(TestBed.inject(RecomendacionStore).detalle('rp-0003')).not.toBeNull();
  });

  it('«Nueva recomendación» y «Editar» abren el asistente', () => {
    const f = crear('cliente');
    boton(f, 'button', 'Nueva recomendación').click();
    f.detectChanges();
    expect(texto(raiz(f).querySelector('.asistente-falso'))).toBe('nueva');
    elegir(f, 'RP-2026-000530');
    (raiz(f).querySelector('[title="Editar"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(texto(raiz(f).querySelector('.asistente-falso'))).toBe('editar');
  });

  it('sin recomendaciones solo pinta el estado vacío', () => {
    // Solo los borradores se eliminan: el historial vacío se simula
    vi.spyOn(TestBed.inject(RecomendacionStore), 'historial').mockReturnValue([]);
    const f = crear('cliente');
    expect(texto(raiz(f).querySelector('nc-rp-vacio'))).toContain(
      'Este cliente aún no tiene recomendaciones registradas.',
    );
    expect(raiz(f).querySelector('.aviso')).toBeNull();
    expect(raiz(f).querySelector('nc-rp-lista')).toBeNull();
  });
});

describe('RpHistorial desde el menú', () => {
  it('pinta el aviso de clientes nuevos, el buscador y el nombre del futuro cliente', () => {
    const f = crear('asesor');
    expect(texto(raiz(f).querySelector('.aviso__titulo'))).toContain('CLIENTES NUEVOS');
    expect(raiz(f).querySelector('.buscador__campo')).not.toBeNull();
    expect(todos(f, '.tarjeta__titulo').map(texto)).toContain('Laura Marcela Torres Gil');
    // Pestaña «Clientes nuevos»: solo futuros clientes
    expect(todos(f, '.pestana').map(texto)[0]).toContain('Clientes nuevos');
    expect(todos(f, '.etiqueta--ficha').length).toBe(0);
  });

  it('«Aprobaciones pendientes» muestra las pendientes, también las de clientes existentes', () => {
    const f = crear('asesor');
    (todos(f, '.pestana')[1] as HTMLButtonElement).click();
    f.detectChanges();
    expect(todos(f, '.tarjeta__titulo').map(texto)).toContain('Óscar Camilo Hernández Ramírez');
    expect(todos(f, '.etiqueta--ficha').length).toBeGreaterThan(0);
    expect(texto(raiz(f).querySelector('nc-rp-detalle .revisar'))).toBe('Revisar y aprobar');
    // Pendiente: el resultado (tag y campo) se ve cuando el asesor la aprueba
    expect(todos(f, '.tarjeta.seleccionada .etiqueta').map(texto)).not.toContain('Rechazó recomendación');
    expect(raiz(f).querySelector('nc-rp-detalle')?.textContent).not.toContain('Resultado');
  });

  it('busca y, sin resultados, «Regresar» limpia la búsqueda', () => {
    const f = crear('asesor');
    const campo = raiz(f).querySelector('.buscador__campo') as HTMLInputElement;
    campo.value = 'gómez';
    campo.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(todos(f, '.tarjeta__titulo').map(texto)).toEqual(['Andrés Felipe Gómez Rincón']);

    campo.value = 'zzz';
    campo.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(todos(f, '.tarjeta')).toHaveLength(0);
    expect(texto(raiz(f).querySelector('nc-rp-vacio .titulo'))).toBe(
      'No se encontraron resultados para "zzz"',
    );
    boton(f, '.regresar', 'Regresar').click();
    f.detectChanges();
    expect(todos(f, '.tarjeta').length).toBeGreaterThan(1);
  });

  it('sin ninguna recomendación pinta la portada', () => {
    const store = TestBed.inject(RecomendacionStore);
    vi.spyOn(store, 'historial').mockReturnValue([]);
    const f = crear('asesor');
    expect(raiz(f).querySelector('nc-rp-portada')).not.toBeNull();
    expect(raiz(f).querySelector('.buscador')).toBeNull();
  });
});
