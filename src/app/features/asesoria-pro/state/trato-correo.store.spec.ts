import { TestBed } from '@angular/core/testing';
import { CLAVE_TRATO_CORREO, TratoCorreoStore } from './trato-correo.store';

describe('TratoCorreoStore', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('de usted por defecto; la elección se recuerda', () => {
    const store = TestBed.inject(TratoCorreoStore);
    expect(store.trato()).toBe('usted');
    store.elegir('tu');
    expect(store.trato()).toBe('tu');
    expect(localStorage.getItem(CLAVE_TRATO_CORREO)).toBe('tu');
  });

  it('arranca con la última elección guardada', () => {
    localStorage.setItem(CLAVE_TRATO_CORREO, 'tu');
    expect(TestBed.inject(TratoCorreoStore).trato()).toBe('tu');
  });
});
