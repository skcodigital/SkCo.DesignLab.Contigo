import { TestBed } from '@angular/core/testing';
import { CopHistorial, FilaHistorial } from './cop-historial';

describe('CopHistorial · conversaciones de otros journeys', () => {
  const fila = (id: number, calificar: boolean): FilaHistorial => ({
    id,
    titulo: 'Revisión de estrategia de inversión',
    detalle: 'Conversación del 16/11/2026 · 1 min',
    estado: 'En seguimiento',
    tono: 'seguimiento',
    calificar,
  });

  const pintar = (otras: FilaHistorial[]) => {
    const f = TestBed.createComponent(CopHistorial);
    f.componentRef.setInput('conversaciones', []);
    f.componentRef.setInput('otras', otras);
    f.detectChanges();
    return f;
  };

  it('ofrece «Calificar experiencia» solo en la conversación cerrada sin encuesta, y avisa cuál', () => {
    const f = pintar([fila(1, false), fila(2, true)]);
    const el = f.nativeElement as HTMLElement;
    const botones = el.querySelectorAll<HTMLButtonElement>('.cop-hist-cal');
    expect(botones.length).toBe(1);
    expect(botones[0].textContent?.trim()).toBe('Calificar experiencia');
    expect(botones[0].getAttribute('aria-haspopup')).toBe('dialog');

    let pedida: number | null = null;
    f.componentInstance.calificarOtra.subscribe((id) => (pedida = id));
    botones[0].click();
    expect(pedida).toBe(2);
  });

  it('al tocar la fila abre esa conversación', () => {
    const f = pintar([fila(7, false)]);
    let abierta: number | null = null;
    f.componentInstance.abrirOtra.subscribe((id) => (abierta = id));
    (f.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.cop-hist-abrir')!.click();
    expect(abierta).toBe(7);
  });
});
