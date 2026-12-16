import { TestBed } from '@angular/core/testing';
import { EstrategiaStore } from './estrategia.store';

describe('EstrategiaStore', () => {
  let store: EstrategiaStore;

  beforeEach(() => {
    localStorage.clear();
    store = TestBed.inject(EstrategiaStore);
  });

  it('arranca sin misión ni conversaciones', () => {
    expect(store.mision()).toBeNull();
    expect(store.enCurso()).toBeNull();
    expect(store.conversaciones()).toEqual([]);
  });

  it('la misión de prueba es de laboratorio, vigente 30 días y abre en Situación con su motivo', () => {
    store.crearMision('concentracion');
    const m = store.mision();
    expect(m?.origen).toBe('laboratorio');
    expect(m?.motivo).toBe('concentracion');
    expect(m?.fecha).toBe('2026-11-16');
    expect(m?.vence).toBe('2026-12-16');
    expect(m?.contratos).toEqual([]);
    expect(store.actual()).toBe('situacion');
    expect(store.motivo()).toBe('concentracion');
    store.cambiarMotivo('solicitud-cliente');
    expect(store.motivo()).toBe('solicitud-cliente');
    expect(store.enCurso()).not.toBeNull();
  });

  it('navegación libre: cualquier parte se abre y verla la marca como revisada; la Decisión no', () => {
    store.crearMision('revision-periodica');
    store.visitarActual();
    store.ir('alternativas');
    store.ir('decision');
    expect(store.actual()).toBe('decision');
    expect([...store.completas()].sort()).toEqual(['alternativas', 'situacion']);
  });

  it('registrar la decisión cierra la conversación en seguimiento por 90 días y la deja en solo lectura', () => {
    store.crearMision('revision-periodica');
    store.registrarDecision({
      codigoDecision: 'mantener-estrategia',
      codigosPasos: [],
      fechaSeguimiento: null,
      notas: null,
    });
    expect(store.soloLectura()).toBe(true);
    expect(store.registrada()?.segHasta).toBe('2027-02-14');
    expect(store.registrada()?.accion).toBeNull();
    expect(store.completas().has('decision')).toBe(true);
    // En solo lectura lo que deja el asesor ya no cambia
    store.cambiarConversacion({ usadas: ['x'], notas: 'nota' });
    expect(store.conversacion().usadas).toEqual([]);
    expect(store.enCurso()).toBeNull();
  });

  it('una decisión que cambia la asignación queda pendiente de Recomendación Profesional o vinculada', () => {
    store.crearMision('revision-periodica');
    store.registrarDecision({
      codigoDecision: 'invested',
      codigosPasos: [],
      fechaSeguimiento: null,
      notas: null,
    });
    expect(store.registrada()?.accion?.label).toBe('Pendiente de Recomendación Profesional');

    store.crearMision('revision-periodica');
    store.cambiarDecision({
      ...store.decision(),
      rp: { id: 'rp-1', folio: 'RP-0001', fecha: '2026-11-16', estado: 'finalizada' },
    });
    store.registrarDecision({
      codigoDecision: 'invested',
      codigosPasos: ['programar-seguimiento'],
      fechaSeguimiento: '2027-04-01',
      notas: null,
    });
    expect(store.registrada()?.accion?.label).toBe('Recomendación Profesional RP-0001 vinculada');
    // Con fecha de seguimiento, el seguimiento va hasta esa fecha
    expect(store.registrada()?.segHasta).toBe('2027-04-01');
  });

  it('calificar solo aplica a una conversación cerrada y queda guardado', () => {
    store.crearMision('revision-periodica');
    store.calificar(0);
    expect(store.conversaciones()[0].calificada).toBe(false);
    store.registrarDecision({
      codigoDecision: 'mantener-estrategia',
      codigosPasos: [],
      fechaSeguimiento: null,
      notas: null,
    });
    store.calificar(0);
    expect(store.conversaciones()[0].calificada).toBe(true);
  });

  it('una fecha de seguimiento antes de los 90 días también manda (como WealthPlanning)', () => {
    store.crearMision('revision-periodica');
    store.registrarDecision({
      codigoDecision: 'mantener-estrategia',
      codigosPasos: [],
      fechaSeguimiento: '2026-12-30',
      notas: null,
    });
    expect(store.registrada()?.segHasta).toBe('2026-12-30');
  });

  it('una misión nueva deja las cerradas en la lista, la más reciente primero, y se guarda en el navegador', () => {
    store.crearMision('revision-periodica');
    store.registrarDecision({
      codigoDecision: 'sin-cambios',
      codigosPasos: [],
      fechaSeguimiento: null,
      notas: null,
    });
    store.crearMision('rendimientos');
    expect(store.conversaciones().length).toBe(2);
    expect(store.conversaciones()[0].mision?.motivo).toBe('rendimientos');
    expect(store.soloLectura()).toBe(false);
    store.ver(1);
    expect(store.soloLectura()).toBe(true);
    expect(JSON.parse(localStorage.getItem('nc-estrategia-lab-v1') ?? '[]')).toHaveLength(2);
  });

  describe('el hilo con SAMI', () => {
    const cerrar = () =>
      store.registrarDecision({
        codigoDecision: 'mantener-estrategia',
        codigosPasos: [],
        fechaSeguimiento: null,
        notas: null,
      });

    it('la primera vez que se abre una parte, SAMI publica lo suyo en esa parte; volver no lo repite', () => {
      store.crearMision('revision-periodica');
      store.visitarActual();
      store.ir('portafolio');
      store.ir('situacion');
      store.ir('portafolio');
      const m = store.mensajes();
      expect(m.map((x) => [x.rol, x.parte, x.naturaleza])).toEqual([
        ['sami', 'situacion', 'dato'],
        ['sami', 'portafolio', 'interpretacion'],
      ]);
      expect(m[0].texto).toContain('Empieza por el contrato');
      expect(m.map((x) => x.id)).toEqual([1, 2]);
    });

    it('lo que escribe el asesor queda en el hilo con la respuesta programada de SAMI; vacío no cuenta', () => {
      store.crearMision('revision-periodica');
      store.enviarTexto('   ');
      expect(store.mensajes()).toEqual([]);
      store.enviarTexto('  ¿Cuál es el saldo?  ');
      const [asesor, sami] = store.mensajes();
      expect(asesor).toMatchObject({
        rol: 'asesor',
        texto: '¿Cuál es el saldo?',
        naturaleza: null,
      });
      expect(sami.rol).toBe('sami');
      expect(sami.texto).toContain('solo uso los datos de las partes del journey');
    });

    it('una respuesta rápida deja la pregunta y la respuesta de SAMI', () => {
      store.crearMision('revision-periodica');
      store.respuestaRapida({
        etiqueta: '¿De dónde sale el perfil?',
        respuesta: { naturaleza: 'dato', texto: 'Del perfil registrado en cada contrato.' },
      });
      expect(store.mensajes().map((x) => [x.rol, x.texto])).toEqual([
        ['asesor', '¿De dónde sale el perfil?'],
        ['sami', 'Del perfil registrado en cada contrato.'],
      ]);
    });

    it('cerrada, ya no se le escribe a SAMI, pero «Pregúntale a SAMI» sigue publicando; el hilo se guarda', () => {
      store.crearMision('revision-periodica');
      cerrar();
      store.enviarTexto('Hola');
      expect(store.mensajes()).toEqual([]);
      store.publicarSami({ naturaleza: 'dato', texto: '«Cliente» responde…' });
      expect(store.mensajes()).toHaveLength(1);
      const guardado = JSON.parse(localStorage.getItem('nc-estrategia-lab-v1') ?? '[]');
      expect(guardado[0].mensajes).toHaveLength(1);
    });
  });
});
