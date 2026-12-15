import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CertificadosModal } from './certificados-modal';

const texto = (el: Element | null): string => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

function abrir(): ComponentFixture<CertificadosModal> {
  const f = TestBed.createComponent(CertificadosModal);
  f.componentRef.setInput('abierta', true);
  f.detectChanges();
  return f;
}

const modal = (): HTMLElement => document.body.querySelector<HTMLElement>('.cc')!;
const boton = (l: string): HTMLButtonElement => modal().querySelector<HTMLButtonElement>(`#cc-btn-${l}`)!;
const generarBtn = (): HTMLButtonElement | undefined =>
  [...modal().querySelectorAll<HTMLButtonElement>('.cc-pie button')].find((b) => texto(b) === 'Generar');

function elegir(f: ComponentFixture<CertificadosModal>, l: string, i: number): void {
  boton(l).click();
  f.detectChanges();
  modal().querySelectorAll<HTMLElement>('[role="option"]')[i].click();
  f.detectChanges();
}

describe('CertificadosModal', () => {
  afterEach(() => document.body.querySelectorAll('.cc-velo').forEach((v) => v.remove()));

  it('empieza solo con el contrato, como en Contigo', () => {
    abrir();
    expect(texto(modal().querySelector('h2'))).toBe('Generar certificados');
    expect(texto(modal().querySelector('.cc-sub'))).toBe('(afiliaciones, retiros, pensionados)');
    expect(modal().querySelectorAll('.cc-campo').length).toBe(1);
    expect(modal().querySelector('.cc-pie')).toBeNull();
  });

  it('la lista de contratos usa la fila de la carta 4x1000', () => {
    const f = abrir();
    boton('contrato').click();
    f.detectChanges();
    const op = modal().querySelector('[role="option"]')!;
    expect(op.querySelector('.c4-fila-t')).not.toBeNull();
    expect(texto(op)).toContain('Saldo Total:');
  });

  it('muestra los pasos en cascada y genera el certificado', () => {
    const f = abrir();
    elegir(f, 'contrato', 0);
    expect(boton('tipo')).not.toBeNull();

    elegir(f, 'tipo', 0);
    expect(texto(boton('tipo'))).toContain('Certificado de Afiliación');
    expect(generarBtn()!.disabled).toBe(true);
    expect(modal().querySelector('.cc-saldo')).toBeNull();

    elegir(f, 'dest', 0);
    expect(texto(modal().querySelector('.cc-saldo'))).toBe('Incluir Saldo');
    expect(generarBtn()!.disabled).toBe(false);

    const crear = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    generarBtn()!.click();
    f.detectChanges();
    expect(crear).toHaveBeenCalled();
    expect(texto(modal().querySelector('h2'))).toBe('¡Todo listo!');
    expect(texto(modal().querySelector('.cc-ok-txt'))).toBe('Se ha generado correctamente el documento, revisar tus descargas.');
    vi.restoreAllMocks();
  });

  it('el texto del certificado sigue al tipo, destinatario y saldo', () => {
    const f = abrir();
    elegir(f, 'contrato', 0);
    elegir(f, 'tipo', 1);
    elegir(f, 'dest', 2);
    const c = f.componentInstance;
    expect(c.texto()).toContain('Embassy of Canada');
    expect(c.texto()).toContain('with a total balance of');
    modal().querySelector<HTMLInputElement>('.cc-saldo input')!.click();
    f.detectChanges();
    expect(c.texto()).not.toContain('total balance');
  });
});
