import { TestBed } from '@angular/core/testing';
import { ConversacionesStore } from '../state/conversaciones.store';
import { claveSimulacion } from '../utils/simulacion';
import { SimuladorRetiro } from './simulador-retiro';

describe('SimuladorRetiro', () => {
  let store: ConversacionesStore;
  let simulador: SimuladorRetiro;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [SimuladorRetiro] });
    store = TestBed.inject(ConversacionesStore);
    simulador = TestBed.inject(SimuladorRetiro);
    store.abrirMision();
    store.definirMonto(10000000);
    store.elegirMotivo('liquidez');
    store.irEtapa(2);
  });
  afterEach(() => vi.useRealTimers());

  const estado = (id: string): string | undefined => store.st().oficiales?.[claveSimulacion(id, 10000000)]?.estado;

  it('simula en paralelo cada contrato que cubre: cargando entre 1 y 1,5 s, luego sus cifras o el error', () => {
    simulador.pedir(store.st());
    expect(['ahorro', 'pension', 'finca', 'cuarto'].map(estado)).toEqual(['cargando', 'cargando', 'cargando', 'cargando']);
    vi.advanceTimersByTime(999);
    expect(estado('ahorro')).toBe('cargando');
    vi.advanceTimersByTime(501);
    expect(['ahorro', 'pension', 'finca'].map(estado)).toEqual(['ok', 'ok', 'ok']);
    expect(estado('cuarto')).toBe('error');
    // Ya pedidas: no se vuelven a pedir
    simulador.pedir(store.st());
    expect(estado('ahorro')).toBe('ok');
  });

  it('al cerrar el journey se olvidan las que no alcanzaron a llegar', () => {
    simulador.pedir(store.st());
    TestBed.resetTestingModule();
    expect(store.st().oficiales).toEqual({});
    vi.advanceTimersByTime(2000);
    expect(store.st().oficiales).toEqual({});
  });
});
