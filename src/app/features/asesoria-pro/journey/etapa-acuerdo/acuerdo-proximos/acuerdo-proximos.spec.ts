import { TestBed } from '@angular/core/testing';
import { CLIENTE } from '../../../data/conversaciones.mock';
import { ConversacionesStore } from '../../../state/conversaciones.store';
import { correoCliente, textoCliente } from '../../../utils/texto-cliente';
import { AcuerdoProximos } from './acuerdo-proximos';

describe('AcuerdoProximos · correo al cliente de usted o de tú', () => {
  let store: ConversacionesStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [AcuerdoProximos] });
    store = TestBed.inject(ConversacionesStore);
    store.abrirMision();
    store.definirMonto(150000000);
    store.elegirMotivo('liquidez');
    store.irEtapa(2);
    store.confirmarContrato();
    store.irEtapa(4);
    store.elegirDecision('pensara');
  });

  it('el resumen para el cliente es el correo: saludo, las líneas del resumen y el cierre', () => {
    const lineas = textoCliente(store.st()).split('\n');
    const usted = correoCliente(store.st());
    expect(usted.startsWith(`Hola, ${CLIENTE.nombre.split(' ')[0]}`)).toBe(true);
    expect(usted).toContain(
      'Gracias por su tiempo hoy. Le comparto el resumen de nuestra conversación sobre «Acompañamiento al retirar».',
    );
    expect(usted).toContain('Resumen de la conversación\n- ' + lineas[1]);
    expect(usted).not.toContain(lineas[0]);
    expect(correoCliente(store.st(), 'tu')).toContain(
      'Quedo a tu disposición para cualquier pregunta.',
    );
  });

  it('con «Enviar resumen…» marcado se elige el trato y cambia «Ver resumen para el cliente»', () => {
    const f = TestBed.createComponent(AcuerdoProximos);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    // Llega marcada: sin la casilla, no se elige el trato
    const casilla = el.querySelector<HTMLInputElement>('.jw-check input[type=checkbox]')!;
    expect(casilla.checked).toBe(true);
    expect(el.querySelector('nc-trato-correo')).not.toBeNull();
    casilla.click();
    f.detectChanges();
    expect(el.querySelector('nc-trato-correo')).toBeNull();
    casilla.click();
    f.detectChanges();
    const radios = [...el.querySelectorAll<HTMLButtonElement>('nc-trato-correo [role=radio]')];
    expect(radios.map((r) => r.textContent?.trim())).toEqual(['Usted', 'Tú']);
    expect(el.querySelector('pre')?.textContent).toContain('Gracias por su tiempo hoy');
    radios[1].click();
    f.detectChanges();
    expect(el.querySelector('pre')?.textContent).toContain(
      'Gracias por tu tiempo hoy. Te comparto',
    );
  });
});
