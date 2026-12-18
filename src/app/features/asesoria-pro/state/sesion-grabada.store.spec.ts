import { TestBed } from '@angular/core/testing';
import { GUIONES_SESION } from '../data/guion-sesion.mock';
import { SEGUNDOS_POR_PARTE } from '../utils/sesion-grabada';
import { claveSesion, SesionGrabadaStore } from './sesion-grabada.store';

describe('SesionGrabadaStore', () => {
  let store: SesionGrabadaStore;
  const parte = SEGUNDOS_POR_PARTE * 1000;
  const est = claveSesion('estrategia', 1);
  const ret = claveSesion('retiro', 1);

  beforeEach(() => {
    store = TestBed.inject(SesionGrabadaStore);
  });

  it('graba con permisos, pausa, reanuda y al detener transcribe lo que faltaba', () => {
    expect(store.de(est).fase).toBe('inactiva');
    expect(store.empezar(est, 'virtual')).toBe(true);
    expect(store.de(est).fase).toBe('pidiendo-permisos');
    store.tic(est, parte);
    expect(store.de(est).ms).toBe(0);
    store.permisos(est);
    store.tic(est, parte * 1.5);
    expect(store.de(est).segmentos.map((s) => s.hablante)).toEqual(['Asesor']);
    store.pausar(est);
    store.tic(est, parte * 10);
    expect(store.de(est).ms).toBe(parte * 1.5);
    store.reanudar(est);
    store.detener(est);
    expect(store.de(est).fase).toBe('terminando');
    store.terminar(est);
    expect(store.de(est).fase).toBe('detenida');
    expect(store.de(est).segmentos).toHaveLength(2);
  });

  it('en virtual guarda qué se comparte (la pestaña si no se dice) y lo conserva al seguir grabando', () => {
    store.empezar(est, 'virtual', 'pantalla');
    expect(store.de(est)).toMatchObject({ modo: 'virtual', compartir: 'pantalla' });
    store.permisos(est);
    store.tic(est, parte * 2);
    store.detener(est);
    store.terminar(est);
    store.empezar(est, 'virtual', 'pestana');
    expect(store.de(est).compartir).toBe('pantalla');
  });

  it('presencial no comparte nada', () => {
    store.empezar(ret, 'presencial', 'pantalla');
    expect(store.de(ret)).toMatchObject({ modo: 'presencial', compartir: null });
    store.detener(ret);
    store.terminar(ret);
    const otra = claveSesion('retiro', 2);
    store.empezar(otra, 'virtual');
    expect(store.de(otra).compartir).toBe('pestana');
  });

  it('una sola grabación a la vez', () => {
    store.empezar(est, 'presencial');
    expect(store.grabando()).toBe(est);
    expect(store.grabandoOtra(ret)).toBe(true);
    expect(store.empezar(ret, 'presencial')).toBe(false);
    expect(store.de(ret).fase).toBe('inactiva');
  });

  it('seguir grabando conserva el modo y lo transcrito, y deja el resumen desactualizado', () => {
    store.empezar(est, 'virtual');
    store.permisos(est);
    store.tic(est, parte * 2);
    store.detener(est);
    store.terminar(est);
    store.pedirResumen(est);
    store.resumenListo(est);
    const r = store.de(est).resumen;
    expect(r.estado === 'listo' && r.vigente).toBe(true);
    expect(store.resumenPara(est)?.decidido).toEqual([]);

    store.empezar(est, 'presencial');
    expect(store.de(est).modo).toBe('virtual');
    store.permisos(est);
    store.tic(est, parte * 10);
    expect(store.de(est).segmentos.length).toBeGreaterThan(2);
    const desactualizado = store.de(est).resumen;
    expect(desactualizado.estado === 'listo' && desactualizado.vigente).toBe(false);
    // El correo sigue con el último resumen hasta que se actualice
    expect(store.resumenPara(est)).not.toBeNull();
  });

  it('el resumen se pide sin grabar y solo con lo transcrito', () => {
    store.pedirResumen(est);
    expect(store.de(est).resumen.estado).toBe('sin-pedir');
    store.empezar(est, 'virtual');
    store.permisos(est);
    store.tic(est, parte * GUIONES_SESION.estrategia.length);
    store.pedirResumen(est);
    expect(store.de(est).resumen.estado).toBe('sin-pedir');
    store.pausar(est);
    store.pedirResumen(est);
    expect(store.de(est).resumen.estado).toBe('pidiendo');
    store.resumenListo(est);
    expect(store.resumenPara(est)?.alertas.length).toBeGreaterThan(0);
  });

  it('al salir del journey se detiene, se conserva lo transcrito y se avisa', () => {
    store.empezar(ret, 'presencial');
    store.permisos(ret);
    store.tic(ret, parte * 1.2);
    store.detenerAlSalir(ret);
    expect(store.de(ret).fase).toBe('detenida');
    expect(store.de(ret).segmentos).toHaveLength(2);
    expect(store.de(ret).aviso).toBe('detenida-al-salir');
    store.cerrarAviso(ret);
    expect(store.de(ret).aviso).toBeNull();
    // Sin nada transcrito no hay aviso
    store.empezar(est, 'presencial');
    store.detenerAlSalir(est);
    expect(store.de(est).fase).toBe('inactiva');
    expect(store.de(est).aviso).toBeNull();
  });

  it('borrar quita la transcripción y el resumen, no mientras se graba', () => {
    store.empezar(ret, 'virtual');
    store.permisos(ret);
    store.tic(ret, parte * 3);
    store.borrar(ret);
    expect(store.de(ret).segmentos).toHaveLength(3);
    store.detener(ret);
    store.terminar(ret);
    store.borrar(ret);
    expect(store.de(ret).fase).toBe('inactiva');
    expect(store.de(ret).segmentos).toEqual([]);
  });
});
