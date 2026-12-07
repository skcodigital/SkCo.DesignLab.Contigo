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
import { CATEGORIAS_PRODUCTOS } from '@features/ficha-cliente/data/productos.mock';

/** Contrato del cliente al que va el aporte. */
interface ContratoCarta {
  /** Número sin «#». */
  readonly numero: string;
  /** Nombre personalizado del plan (como en la pestaña Productos); sin él se muestra solo el número. */
  readonly nombre?: string;
  /** Para lectores de pantalla: «-ED Nombre, contrato #…». */
  readonly etiqueta: string;
  // Mismos datos que la fila de la pestaña Productos
  readonly edicion?: string;
  readonly emoji?: string;
  readonly contrato: string;
  readonly tag?: string;
  readonly fondo: string;
  readonly saldo: string;
}

/** Contratos de Ahorro Voluntario e Inversión de la ficha (los que pueden recibir aportes). */
const CONTRATOS: readonly ContratoCarta[] = CATEGORIAS_PRODUCTOS.flatMap((cat) => cat.productos).map((p) => ({
  numero: p.contrato.replace('#', ''),
  nombre: p.nombre,
  etiqueta: `${p.edicion ? p.edicion + ' ' : ''}${p.nombre}, contrato ${p.contrato}, saldo total ${p.saldoTotal}`,
  edicion: p.edicion,
  emoji: p.emoji,
  contrato: p.contrato,
  tag: p.tag,
  fondo: p.fondo,
  saldo: p.saldoTotal,
}));

/** Ejemplo de contrato sin nombre personalizado (solo en la carta; ficticio). */
const SIN_NOMBRE: ContratoCarta = {
  numero: '301000061174',
  etiqueta: 'Contrato #301000061174, saldo total $3.250.000',
  contrato: '#301000061174',
  fondo: 'Fondo De Inversión Colectiva Skandia Efectivo',
  saldo: '$3.250.000',
};

/** Cuenta Bancolombia registrada (por ahora la carta solo aplica a Bancolombia). */
interface CuentaCarta {
  readonly id: number;
  readonly tipo: 'Ahorros' | 'Corriente';
  readonly digitos: string;
  readonly predeterminada?: boolean;
}

const TITULAR = 'Óscar Camilo Hernández Ramírez';
const DOCUMENTO = '111111111';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/**
 * Modal «Generar carta 4x1000» (prototipo de 4x1000/carta-4x1000-prototipo.html): contrato, cuenta Bancolombia y valor
 * del aporte (opcional) a la izquierda; vista previa de la carta con descargar, WhatsApp y correo a la derecha.
 * El microcopy de la carta es de ejemplo (pendiente de validar con cumplimiento).
 */
@Component({
  selector: 'nc-carta-4x1000-modal',
  imports: [NgTemplateOutlet],
  templateUrl: './carta-4x1000-modal.html',
  styleUrl: './carta-4x1000-modal.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'abierta() && !selAbierto() && cerrar()' },
})
export class Carta4x1000Modal {
  readonly abierta = model(false);

  protected readonly titular = TITULAR;
  protected readonly documento = DOCUMENTO;
  protected readonly contratos: readonly ContratoCarta[] = [...CONTRATOS, SIN_NOMBRE];

  protected readonly contrato = signal(this.contratos[0].numero);
  protected readonly contratoElegido = computed(() => this.contratos.find((c) => c.numero === this.contrato()) ?? this.contratos[0]);

  // ---- Selector de contrato (lista propia: cada opción se ve como la fila de Productos) ----
  protected readonly selAbierto = signal(false);
  protected readonly selActiva = signal(0);
  private readonly selBoton = viewChild<ElementRef<HTMLButtonElement>>('selBoton');
  private readonly selLista = viewChild<ElementRef<HTMLUListElement>>('selLista');
  protected readonly cuentas = signal<readonly CuentaCarta[]>([{ id: 1, tipo: 'Corriente', digitos: '1000568901', predeterminada: true }]);
  protected readonly cuentaId = signal<number | null>(1);
  protected readonly monto = signal(0);

  // ---- Formulario «Agregar cuenta» (también para editar) ----
  protected readonly formAbierto = signal(false);
  protected readonly editando = signal<number | null>(null);
  protected readonly nuevoTipo = signal<'Ahorros' | 'Corriente'>('Ahorros');
  protected readonly nuevoNumero = signal('');
  protected readonly nuevoTitular = signal(false);
  protected readonly errorCuenta = signal(false);
  private secuencia = 1;
  protected readonly numeroValido = computed(() => this.nuevoNumero().replace(/\D/g, '').length >= 6);

  /** En la carta: «No. 301000052847 (Viaje)». */
  protected readonly contratoCarta = computed(() => {
    const c = this.contratos.find((x) => x.numero === this.contrato());
    return c ? `No. ${c.numero}${c.nombre ? ` (${c.nombre})` : ''}` : '';
  });
  protected readonly cuentaElegida = computed(() => this.cuentas().find((c) => c.id === this.cuentaId()) ?? null);
  /** La carta se puede generar con contrato y cuenta; el valor es opcional. */
  protected readonly lista = computed(() => !!this.cuentaElegida());
  protected readonly montoTxt = computed(() => (this.monto() ? new Intl.NumberFormat('es-CO').format(this.monto()) : ''));
  protected readonly carta = computed(() => (this.lista() ? this.textoCarta() : ''));

  private readonly velo = viewChild<ElementRef<HTMLElement>>('velo');
  private readonly caja = viewChild<ElementRef<HTMLElement>>('caja');
  private readonly titulo = viewChild<ElementRef<HTMLElement>>('titulo');
  private volverA: HTMLElement | null = null;

  constructor() {
    // La modal vive dentro del panel de la pestaña (que crea su propio contexto de capas): al abrir se lleva al body
    // para quedar por encima de todo (p. ej. el globo «Ahora en Contigo» de Planeación Pro).
    // Lista de contratos abierta: foco en la lista y la opción activa a la vista.
    afterRenderEffect(() => {
      const ul = this.selLista()?.nativeElement;
      if (!ul) return;
      if (document.activeElement !== ul) ul.focus();
      ul.querySelector<HTMLElement>(`#c4-op-${this.selActiva()}`)?.scrollIntoView({ block: 'nearest' });
    });
    afterRenderEffect(() => {
      const velo = this.velo()?.nativeElement;
      if (velo && velo.parentElement !== document.body) document.body.appendChild(velo);
    });
    // Al abrir: foco en el título y se recuerda a dónde devolverlo al cerrar.
    afterRenderEffect(() => {
      if (!this.abierta()) return;
      const caja = this.caja()?.nativeElement;
      if (!caja || caja.contains(document.activeElement)) return;
      this.volverA = document.activeElement as HTMLElement | null;
      this.titulo()?.nativeElement.focus();
    });
  }

  protected alternarSel(): void {
    if (this.selAbierto()) this.cerrarSel();
    else {
      this.selActiva.set(Math.max(0, this.contratos.findIndex((c) => c.numero === this.contrato())));
      this.selAbierto.set(true);
    }
  }

  private cerrarSel(devolverFoco = true): void {
    this.selAbierto.set(false);
    if (devolverFoco) this.selBoton()?.nativeElement.focus();
  }

  protected elegirContrato(numero: string): void {
    this.contrato.set(numero);
    this.cerrarSel();
  }

  protected teclaSelBoton(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!this.selAbierto()) this.alternarSel();
    }
  }

  protected teclaSelLista(e: KeyboardEvent): void {
    const n = this.contratos.length;
    switch (e.key) {
      case 'ArrowDown':
        this.selActiva.update((i) => Math.min(n - 1, i + 1));
        break;
      case 'ArrowUp':
        this.selActiva.update((i) => Math.max(0, i - 1));
        break;
      case 'Home':
        this.selActiva.set(0);
        break;
      case 'End':
        this.selActiva.set(n - 1);
        break;
      case 'Enter':
      case ' ':
        this.elegirContrato(this.contratos[this.selActiva()].numero);
        break;
      case 'Escape':
        this.cerrarSel();
        break;
      case 'Tab':
        this.cerrarSel(false);
        return;
      default:
        return;
    }
    e.preventDefault();
    e.stopPropagation();
  }

  protected salirFocoSel(e: FocusEvent): void {
    const dentro = e.relatedTarget instanceof Node && (e.currentTarget as HTMLElement).contains(e.relatedTarget);
    if (!dentro && this.selAbierto()) this.cerrarSel(false);
  }

  protected nombreCuenta(c: CuentaCarta): string {
    return `Cuenta ${c.tipo === 'Ahorros' ? 'de Ahorros' : 'Corriente'} •••• ${c.digitos.slice(-4)}`;
  }

  protected valor(e: Event): string {
    return (e.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected escribirMonto(e: Event): void {
    const input = e.target as HTMLInputElement;
    const n = parseInt(input.value.replace(/\D/g, ''), 10) || 0;
    this.monto.set(n);
    input.value = this.montoTxt();
  }

  // ---- Cuentas ----
  protected agregarCuenta(): void {
    this.editando.set(null);
    this.nuevoTipo.set('Ahorros');
    this.nuevoNumero.set('');
    this.nuevoTitular.set(false);
    this.errorCuenta.set(false);
    this.formAbierto.set(true);
  }

  protected editarCuenta(c: CuentaCarta): void {
    this.editando.set(c.id);
    this.nuevoTipo.set(c.tipo);
    this.nuevoNumero.set(c.digitos);
    this.nuevoTitular.set(true);
    this.errorCuenta.set(false);
    this.formAbierto.set(true);
  }

  protected eliminarCuenta(c: CuentaCarta): void {
    this.cuentas.update((l) => l.filter((x) => x.id !== c.id));
    if (this.cuentaId() === c.id) this.cuentaId.set(this.cuentas()[0]?.id ?? null);
  }

  protected cancelarCuenta(): void {
    this.formAbierto.set(false);
    this.editando.set(null);
  }

  protected guardarCuenta(): void {
    const digitos = this.nuevoNumero().replace(/\D/g, '');
    if (digitos.length < 6 || !this.nuevoTitular()) {
      this.errorCuenta.set(true);
      return;
    }
    const id = this.editando();
    if (id !== null) {
      this.cuentas.update((l) => l.map((c) => (c.id === id ? { ...c, tipo: this.nuevoTipo(), digitos } : c)));
    } else {
      const nueva: CuentaCarta = { id: ++this.secuencia, tipo: this.nuevoTipo(), digitos };
      this.cuentas.update((l) => [...l, nueva]);
      this.cuentaId.set(nueva.id);
    }
    this.cancelarCuenta();
  }

  // ---- Carta ----
  private textoCarta(): string {
    const hoy = new Date();
    const fecha = `${hoy.getDate()} de ${MESES[hoy.getMonth()]} de ${hoy.getFullYear()}`;
    const cuenta = this.cuentaElegida();
    const nombreCuenta = cuenta ? this.nombreCuenta(cuenta).replace('Cuenta', 'cuenta') : '';
    const transferencia = this.monto()
      ? `la transferencia por valor de $${this.montoTxt()}`
      : 'las transferencias';
    const verbo = this.monto() ? 'sea marcada como exenta' : 'sean marcadas como exentas';
    return (
      `Bogotá, ${fecha}\n\n` +
      'Señores\nBANCOLOMBIA S.A.\n\n' +
      'Asunto: Solicitud de exención del Gravamen a los Movimientos Financieros (4x1000)\n\n' +
      `Yo, ${TITULAR}, identificado con documento de identidad No. ${DOCUMENTO}, titular de la ${nombreCuenta}, ` +
      `solicito de manera respetuosa que ${transferencia} con destino al contrato ${this.contratoCarta()} de Skandia ` +
      `${verbo} del Gravamen a los Movimientos Financieros, de acuerdo con lo establecido en el artículo 879 del ` +
      'Estatuto Tributario para traslados a cuentas de fondos de inversión colectiva y fondos de pensiones voluntarias.\n\n' +
      `Agradezco su gestión.\n\nCordialmente,\n${TITULAR}`
    );
  }

  protected descargar(): void {
    const url = URL.createObjectURL(new Blob([this.carta()], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'carta-4x1000.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  protected whatsapp(): void {
    window.open('https://wa.me/?text=' + encodeURIComponent(this.carta()), '_blank', 'noopener');
  }

  protected correo(): void {
    window.location.href = 'mailto:?subject=' + encodeURIComponent('Carta 4x1000') + '&body=' + encodeURIComponent(this.carta());
  }

  // ---- Modal ----
  protected cerrar(): void {
    this.abierta.set(false);
    this.formAbierto.set(false);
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
      ...(this.caja()?.nativeElement.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select, [tabindex="0"]',
      ) ?? []),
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
