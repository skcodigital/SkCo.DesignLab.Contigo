import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  CONTRATOS_DOCUMENTOS,
  DOCUMENTO_TITULAR,
  fechaLarga,
  fechaLargaEn,
  TITULAR_DOCUMENTOS,
} from '@features/ficha-cliente/data/contratos-documentos.mock';

export type TipoCertificado = 'afiliacion' | 'afiliacion-en' | 'retiro';

/** Tipos de certificado, con el texto de Contigo. */
export const TIPOS_CERTIFICADO: readonly { readonly id: TipoCertificado; readonly nombre: string }[] = [
  { id: 'afiliacion', nombre: 'Certificado de Afiliación' },
  { id: 'afiliacion-en', nombre: 'Certificado de Afiliación en Ingles' },
  { id: 'retiro', nombre: 'Certificado de Retiro' },
];

/** Destinatarios, con el texto de Contigo («dirigido a …»); `en` para el certificado en inglés. */
export const DESTINATARIOS: readonly { readonly id: string; readonly nombre: string; readonly en: string }[] = [
  { id: 'quien-interese', nombre: 'quien interese', en: 'To whom it may concern' },
  { id: 'embajada-uk', nombre: 'la Embajada Británica', en: 'British Embassy' },
  { id: 'embajada-ca', nombre: 'la Embajada de Canadá', en: 'Embassy of Canada' },
];

type Lista = 'contrato' | 'tipo' | 'dest';

/**
 * Modal «Generar certificados» de la pestaña Documentos, igual a Contigo: contrato → tipo de certificado →
 * destinatario → «Incluir Saldo», con Regresar / Generar y la confirmación «¡Todo listo!». Lo único distinto es la
 * lista de contratos, que usa la fila de la carta 4x1000 (como en la pestaña Productos).
 */
@Component({
  selector: 'nc-certificados-modal',
  imports: [NgTemplateOutlet],
  templateUrl: './certificados-modal.html',
  // La fila y la lista de contratos son las de la carta 4x1000 (c4-sel-lista, c4-fila…)
  styleUrls: ['../carta-4x1000-modal/carta-4x1000-modal.scss', './certificados-modal.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'abierta() && !lista() && cerrar()' },
})
export class CertificadosModal {
  readonly abierta = model(false);

  protected readonly contratos = CONTRATOS_DOCUMENTOS;
  protected readonly tipos = TIPOS_CERTIFICADO;
  protected readonly destinatarios = DESTINATARIOS;

  protected readonly contrato = signal<string | null>(null);
  protected readonly tipo = signal<TipoCertificado | null>(null);
  protected readonly destinatario = signal<string | null>(null);
  protected readonly incluirSaldo = signal(true);
  /** Confirmación «¡Todo listo!». */
  protected readonly generado = signal(false);

  protected readonly contratoElegido = computed(() => this.contratos.find((c) => c.numero === this.contrato()) ?? null);
  protected readonly tipoElegido = computed(() => this.tipos.find((t) => t.id === this.tipo()) ?? null);
  protected readonly destElegido = computed(() => this.destinatarios.find((d) => d.id === this.destinatario()) ?? null);
  protected readonly listo = computed(() => !!this.contratoElegido() && !!this.tipoElegido() && !!this.destElegido());

  // ---- Listas desplegables (una abierta a la vez) ----
  protected readonly lista = signal<Lista | null>(null);
  protected readonly activa = signal(0);
  private readonly listaEl = viewChild<ElementRef<HTMLUListElement>>('listaEl');

  private readonly velo = viewChild<ElementRef<HTMLElement>>('velo');
  private readonly caja = viewChild<ElementRef<HTMLElement>>('caja');
  private readonly titulo = viewChild<ElementRef<HTMLElement>>('titulo');
  private volverA: HTMLElement | null = null;

  constructor() {
    afterRenderEffect(() => {
      const ul = this.listaEl()?.nativeElement;
      if (!ul) return;
      if (document.activeElement !== ul) ul.focus();
      ul.querySelector<HTMLElement>(`#cc-op-${this.activa()}`)?.scrollIntoView?.({ block: 'nearest' });
    });
    // La modal se lleva al body para quedar por encima de todo (como la carta 4x1000).
    afterRenderEffect(() => {
      const velo = this.velo()?.nativeElement;
      if (velo && velo.parentElement !== document.body) document.body.appendChild(velo);
    });
    afterRenderEffect(() => {
      if (!this.abierta()) return;
      const caja = this.caja()?.nativeElement;
      if (!caja || caja.contains(document.activeElement)) return;
      this.volverA = document.activeElement as HTMLElement | null;
      this.titulo()?.nativeElement.focus();
    });
  }

  private largo(l: Lista): number {
    return l === 'contrato' ? this.contratos.length : l === 'tipo' ? this.tipos.length : this.destinatarios.length;
  }

  private indiceElegido(l: Lista): number {
    if (l === 'contrato') return this.contratos.findIndex((c) => c.numero === this.contrato());
    if (l === 'tipo') return this.tipos.findIndex((t) => t.id === this.tipo());
    return this.destinatarios.findIndex((d) => d.id === this.destinatario());
  }

  protected alternar(l: Lista): void {
    if (this.lista() === l) this.cerrarLista();
    else {
      this.activa.set(Math.max(0, this.indiceElegido(l)));
      this.lista.set(l);
    }
  }

  private cerrarLista(devolverFoco = true): void {
    const l = this.lista();
    this.lista.set(null);
    if (devolverFoco && l) this.caja()?.nativeElement.querySelector<HTMLElement>(`#cc-btn-${l}`)?.focus();
  }

  protected elegir(l: Lista, i: number): void {
    if (l === 'contrato') this.contrato.set(this.contratos[i].numero);
    else if (l === 'tipo') this.tipo.set(this.tipos[i].id);
    else this.destinatario.set(this.destinatarios[i].id);
    this.cerrarLista();
  }

  protected teclaBoton(e: KeyboardEvent, l: Lista): void {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && this.lista() !== l) {
      e.preventDefault();
      this.alternar(l);
    }
  }

  protected teclaLista(e: KeyboardEvent, l: Lista): void {
    const n = this.largo(l);
    switch (e.key) {
      case 'ArrowDown':
        this.activa.update((i) => Math.min(n - 1, i + 1));
        break;
      case 'ArrowUp':
        this.activa.update((i) => Math.max(0, i - 1));
        break;
      case 'Home':
        this.activa.set(0);
        break;
      case 'End':
        this.activa.set(n - 1);
        break;
      case 'Enter':
      case ' ':
        this.elegir(l, this.activa());
        break;
      case 'Escape':
        this.cerrarLista();
        break;
      case 'Tab':
        this.cerrarLista(false);
        return;
      default:
        return;
    }
    e.preventDefault();
    e.stopPropagation();
  }

  protected salirFoco(e: FocusEvent, l: Lista): void {
    const dentro = e.relatedTarget instanceof Node && (e.currentTarget as HTMLElement).contains(e.relatedTarget);
    if (!dentro && this.lista() === l) this.cerrarLista(false);
  }

  // ---- Generar ----
  protected generar(): void {
    if (!this.listo()) return;
    const url = URL.createObjectURL(new Blob([this.texto()], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `certificado-${this.tipo()}-${this.contrato()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    this.generado.set(true);
  }

  protected volverAGenerar(): void {
    this.generado.set(false);
  }

  /** Texto de ejemplo del certificado que se descarga (pendiente de validar con Cumplimiento). */
  texto(): string {
    const c = this.contratoElegido();
    const d = this.destElegido();
    if (!c || !d) return '';
    const hoy = new Date();
    const contrato = `No. ${c.numero}${c.nombre ? ` (${c.nombre})` : ''}`;
    if (this.tipo() === 'afiliacion-en') {
      const saldo = this.incluirSaldo() ? `, with a total balance of ${c.saldo} as of this date` : '';
      return (
        `Bogotá, ${fechaLargaEn(hoy)}\n\n${d.en}\n\n` +
        `Skandia certifies that ${TITULAR_DOCUMENTOS}, holder of identification document No. ${DOCUMENTO_TITULAR}, ` +
        `is affiliated with the ${c.fondo} under contract ${contrato}${saldo}.\n\nSincerely,\nSkandia`
      );
    }
    const saldo = this.incluirSaldo() ? `, con un saldo total de ${c.saldo} a la fecha` : '';
    const cuerpo =
      this.tipo() === 'retiro'
        ? `es titular del contrato ${contrato} del ${c.fondo}${saldo}, y que de este contrato ha realizado retiros.`
        : `se encuentra afiliado al ${c.fondo} mediante el contrato ${contrato}${saldo}.`;
    return (
      `Bogotá, ${fechaLarga(hoy)}\n\nDirigido a ${d.nombre}\n\n` +
      `Skandia certifica que ${TITULAR_DOCUMENTOS}, identificado con documento de identidad No. ${DOCUMENTO_TITULAR}, ${cuerpo}\n\n` +
      'Cordialmente,\nSkandia'
    );
  }

  // ---- Modal ----
  protected cerrar(): void {
    this.abierta.set(false);
    this.lista.set(null);
    this.generado.set(false);
    this.contrato.set(null);
    this.tipo.set(null);
    this.destinatario.set(null);
    this.incluirSaldo.set(true);
    const destino = this.volverA;
    this.volverA = null;
    if (destino?.isConnected) destino.focus();
  }

  protected clicVelo(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.cerrar();
  }

  /** Mantiene el foco dentro de la modal con Tab / Shift+Tab. */
  protected atraparFoco(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;
    const focos = [
      ...(this.caja()?.nativeElement.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex="0"]') ?? []),
    ];
    const primero = focos[0];
    const ultimo = focos[focos.length - 1];
    if (e.shiftKey && document.activeElement === primero) {
      e.preventDefault();
      ultimo?.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero?.focus();
    }
  }
}
