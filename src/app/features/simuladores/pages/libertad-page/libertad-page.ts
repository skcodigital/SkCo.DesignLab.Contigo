import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { RUTAS } from '@core/constants/rutas';
import { leerMonto, leerTasa, pesos } from '@features/simuladores/utils/consolidacion';
import { acumular, enRango, pasoBonito, rentaMensual, serieEvolucion, type PuntoEvolucion } from '@features/simuladores/utils/libertad';

interface Perfil {
  readonly id: string;
  readonly nombre: string;
  /** Tasa E.A. en %; `null` = «Otro» (la escribe el asesor) */
  readonly tasa: number | null;
}

const PERFILES_AHORRO: readonly Perfil[] = [
  { id: 'conservador', nombre: 'Conservador', tasa: 5 },
  { id: 'moderado', nombre: 'Moderado', tasa: 6 },
  { id: 'agresivo', nombre: 'Agresivo', tasa: 7 },
  { id: 'otro', nombre: 'Otro', tasa: null },
];

const PERFILES_RETIRO: readonly Perfil[] = [
  { id: 'conservador', nombre: 'Conservador', tasa: 5 },
  { id: 'moderado', nombre: 'Moderado', tasa: 6 },
  { id: 'otro', nombre: 'Otro', tasa: null },
];

/** Rangos de los campos (ayudas bajo cada campo) */
const MAX_INICIAL = 5_000_000_000;
const MAX_APORTE = 1_000_000_000;
const MAX_TASA_OTRO = 30;

/**
 * Simulador de Libertad Financiera (Comercial → Simuladores): etapa de ahorro (inversión inicial, aporte mensual con
 * incremento anual, plazo y perfil) y etapa de retiro (plazo y perfil). Muestra cuánto acumularía el cliente y qué
 * renta mensual podría recibir después; se recalcula al escribir.
 */
@Component({
  selector: 'nc-libertad-page',
  imports: [RouterLink],
  templateUrl: './libertad-page.html',
  styleUrl: './libertad-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LibertadPage {
  protected readonly rutaSimuladores = '/' + RUTAS.simuladores;
  protected readonly perfilesAhorro = PERFILES_AHORRO;
  protected readonly perfilesRetiro = PERFILES_RETIRO;
  protected readonly maxInicial = pesos(MAX_INICIAL);
  protected readonly maxAporte = pesos(MAX_APORTE);
  protected readonly maxTasaOtro = MAX_TASA_OTRO;
  protected readonly pesos = pesos;

  // Etapa de ahorro
  protected readonly inicial = signal(0);
  protected readonly aporte = signal(0);
  protected readonly incremento = signal(5);
  protected readonly aniosAhorro = signal(5);
  protected readonly perfilAhorro = signal('conservador');
  protected readonly tasaOtroAhorro = signal(0);
  // Etapa de retiro
  protected readonly aniosRetiro = signal(5);
  protected readonly perfilRetiro = signal('conservador');
  protected readonly tasaOtroRetiro = signal(0);

  /** Bienvenida «¿Cómo funciona?»: se abre al entrar al simulador y desde el enlace. */
  protected readonly ayudaAbierta = signal(true);
  /** Móvil: el formulario se abre a pantalla completa desde el estado vacío. */
  protected readonly formMovil = signal(false);

  private readonly tasaAhorro = computed(() => this.tasaDe(PERFILES_AHORRO, this.perfilAhorro(), this.tasaOtroAhorro()));
  private readonly tasaRetiro = computed(() => this.tasaDe(PERFILES_RETIRO, this.perfilRetiro(), this.tasaOtroRetiro()));

  /** Sin inversión inicial ni aporte no hay proyección. */
  protected readonly hayDatos = computed(() => this.inicial() > 0 || this.aporte() > 0);

  protected readonly ahorro = computed(() =>
    acumular(this.inicial(), this.aporte(), this.incremento(), this.aniosAhorro(), this.tasaAhorro()),
  );
  protected readonly renta = computed(() => rentaMensual(this.ahorro().saldo, this.aniosRetiro(), this.tasaRetiro()));
  protected readonly totalRecibido = computed(() =>
    this.aniosRetiro() > 0 ? this.renta() * this.aniosRetiro() * 12 : this.ahorro().saldo,
  );
  protected readonly textoTasaAhorro = computed(() => this.tasaTexto(this.tasaAhorro()));
  protected readonly textoTasaRetiro = computed(() => this.tasaTexto(this.tasaRetiro()));

  /** Saldo y lo aportado año a año (gráfica y tabla). */
  protected readonly serie = computed(() =>
    serieEvolucion(
      this.inicial(),
      this.aporte(),
      this.incremento(),
      this.aniosAhorro(),
      this.tasaAhorro(),
      this.aniosRetiro(),
      this.tasaRetiro(),
    ),
  );

  /** Tabla del acordeón: etapa de ahorro (desde el año 0) y de retiro (desde el último año de ahorro). */
  protected readonly tabla = computed(() => {
    const s = this.serie();
    const ahorro = s.filter((p) => p.etapa === 'ahorro');
    const retiro = s.filter((p) => p.etapa === 'retiro');
    const grupos: { titulo: string; filas: PuntoEvolucion[] }[] = [{ titulo: 'Etapa de ahorro', filas: ahorro }];
    if (retiro.length) grupos.push({ titulo: 'Etapa de retiro', filas: [ahorro[ahorro.length - 1], ...retiro] });
    return grupos;
  });
  protected readonly tablaAbierta = signal(false);

  // ---- Gráfica (mismo lienzo que Contigo: 896 × 280) ----
  protected readonly grafica = computed(() => {
    const pts = this.serie();
    const n = Math.max(1, pts[pts.length - 1].anio);
    const [x0, x1, y0, y1] = [67, 880, 244, 28];
    const max = Math.max(1, ...pts.map((p) => Math.max(p.saldo, p.aportado)));
    const paso = pasoBonito(max / 4);
    const tope = paso * 4;
    const x = (a: number) => x0 + ((x1 - x0) * a) / n;
    const y = (v: number) => y0 - ((y0 - y1) * v) / tope;
    const linea = (f: (p: PuntoEvolucion) => number) =>
      pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.anio).toFixed(1)},${y(f(p)).toFixed(1)}`).join(' ');
    const saldo = linea((p) => p.saldo);
    const cada = n <= 15 ? 1 : n <= 40 ? 5 : 10;
    const anios = Array.from({ length: n + 1 }, (_, a) => a).filter((a) => a % cada === 0 || a === n);
    const corte = this.aniosRetiro() > 0 && this.aniosAhorro() > 0 ? x(this.aniosAhorro()) : null;
    return {
      saldo,
      aportado: linea((p) => p.aportado),
      area: `${saldo} L${x1},${y0} L${x0},${y0} Z`,
      rejilla: [0, 1, 2, 3, 4].map((i) => ({ y: y(paso * i), texto: this.etiquetaEje(paso * i) })),
      ejeX: anios.map((a) => ({ x: x(a), texto: a })),
      corte,
      puntos: pts.map((p) => ({ ...p, x: x(p.anio), ys: y(p.saldo), ya: y(p.aportado) })),
    };
  });

  /** Índice del año señalado en la gráfica (hover o teclado). */
  protected readonly foco = signal<number | null>(null);
  protected readonly puntoFoco = computed(() => {
    const i = this.foco();
    return i === null ? null : (this.grafica().puntos[i] ?? null);
  });

  protected moverGrafica(e: PointerEvent): void {
    const svg = e.currentTarget as SVGSVGElement;
    const r = svg.getBoundingClientRect();
    const vx = ((e.clientX - r.left) / r.width) * 896;
    const pts = this.grafica().puntos;
    let mejor = 0;
    pts.forEach((p, i) => {
      if (Math.abs(p.x - vx) < Math.abs(pts[mejor].x - vx)) mejor = i;
    });
    this.foco.set(mejor);
  }

  protected teclaGrafica(e: KeyboardEvent): void {
    const total = this.grafica().puntos.length;
    const i = this.foco() ?? -1;
    if (e.key === 'ArrowRight') this.foco.set(Math.min(total - 1, i + 1));
    else if (e.key === 'ArrowLeft') this.foco.set(Math.max(0, i - 1));
    else return;
    e.preventDefault();
  }

  private etiquetaEje(v: number): string {
    if (v === 0) return '$0';
    if (v >= 1_000_000) return `$${(v / 1_000_000).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M`;
    return pesos(v);
  }

  // Modal «¿Cómo funciona?»: se mueve al body para quedar sobre el header y los globos.
  private readonly modal = viewChild<ElementRef<HTMLElement>>('modal');

  constructor() {
    afterRenderEffect(() => {
      const el = this.modal()?.nativeElement;
      if (el && el.parentElement !== document.body) document.body.appendChild(el);
    });
    // Con el formulario móvil o el modal abiertos, la página de atrás no hace scroll (evita el doble scroll).
    effect(() => {
      const bloquear = this.formMovil() || this.ayudaAbierta();
      document.documentElement.style.overflow = bloquear ? 'hidden' : '';
      document.body.style.overflow = bloquear ? 'hidden' : '';
    });
    inject(DestroyRef).onDestroy(() => {
      this.modal()?.nativeElement.remove();
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    });
  }

  protected cerrarAyuda(): void {
    this.ayudaAbierta.set(false);
  }

  private tasaDe(perfiles: readonly Perfil[], id: string, otro: number): number {
    return perfiles.find((p) => p.id === id)?.tasa ?? otro;
  }

  private tasaTexto(t: number): string {
    return `${String(t).replace('.', ',')} % E.A.`;
  }

  protected etiquetaPerfil(p: Perfil): string {
    return p.tasa === null ? p.nombre : `${p.nombre} (${p.tasa} % E.A.)`;
  }

  // ---- Campos ----
  protected montoTxt(v: number): string {
    return v ? pesos(v) : '';
  }

  protected escribirMonto(e: Event, campo: 'inicial' | 'aporte'): void {
    const input = e.target as HTMLInputElement;
    const max = campo === 'inicial' ? MAX_INICIAL : MAX_APORTE;
    const v = enRango(leerMonto(input.value), 0, max);
    this[campo].set(v);
    input.value = this.montoTxt(v);
  }

  protected escribirNumero(e: Event, campo: 'incremento' | 'aniosAhorro' | 'aniosRetiro', max: number): void {
    const input = e.target as HTMLInputElement;
    const v = enRango(Math.round(leerTasa(input.value)), 0, max);
    this[campo].set(v);
    input.value = input.value === '' ? '' : String(v);
  }

  /** Al salir del campo vacío vuelve a 0. */
  protected completar(e: Event): void {
    const input = e.target as HTMLInputElement;
    if (input.value === '') input.value = '0';
  }

  protected escribirTasaOtro(e: Event, campo: 'tasaOtroAhorro' | 'tasaOtroRetiro'): void {
    const input = e.target as HTMLInputElement;
    this[campo].set(enRango(leerTasa(input.value), 0, MAX_TASA_OTRO));
  }
}
