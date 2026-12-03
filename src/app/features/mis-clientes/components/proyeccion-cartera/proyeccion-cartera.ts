import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { milMillones } from '@features/mis-clientes/utils/cartera';
import {
  BASE_CARTERA,
  Horizonte,
  historico,
  impactoClientes,
  mesRelativo,
  proyectar,
  SUPUESTOS,
} from '@features/mis-clientes/utils/proyeccion';

const W = 600;
const H = 240;
const MESES_HISTORIA = 6;

interface Punto {
  readonly mes: string;
  readonly real?: number;
  readonly con?: number;
  readonly sin?: number;
}

/**
 * «Proyección de tu cartera»: saldo de los últimos 6 meses y lo que podría pasar en los próximos
 * meses con y sin seguimiento, según los aportes y retiros de los clientes. Modelo ilustrativo.
 */
@Component({
  selector: 'nc-proyeccion-cartera',
  templateUrl: './proyeccion-cartera.html',
  styleUrl: './proyeccion-cartera.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProyeccionCartera {
  protected readonly horizontes: readonly Horizonte[] = [3, 6, 12];
  protected readonly horizonte = signal<Horizonte>(6);
  /** Mes resaltado por el cursor o el teclado (posición en la serie). */
  protected readonly foco = signal<number | null>(null);

  protected readonly base = BASE_CARTERA;
  protected readonly supuestos = SUPUESTOS;
  protected readonly fmt = milMillones;
  protected readonly abs = Math.abs;
  protected readonly corto = (v: number) => milMillones(v).replace(' mil M', ' mM');
  protected readonly pct = (f: number) => `${Math.round(Math.abs(f - 1) * 100)}%`;

  private readonly hoy = new Date();

  protected readonly puntos = computed<Punto[]>(() => {
    const h = this.horizonte();
    const real = historico(MESES_HISTORIA);
    const con = proyectar(h, 'con');
    const sin = proyectar(h, 'sin');
    const out: Punto[] = real.map((v, i) => ({ mes: mesRelativo(this.hoy, i - MESES_HISTORIA), real: v }));
    out[MESES_HISTORIA] = { ...out[MESES_HISTORIA], con: con[0], sin: sin[0] };
    for (let i = 1; i <= h; i++) out.push({ mes: mesRelativo(this.hoy, i), con: con[i], sin: sin[i] });
    return out;
  });

  protected readonly resumen = computed(() => {
    const p = this.puntos();
    const fin = p[p.length - 1];
    const con = fin.con!;
    const sin = fin.sin!;
    return {
      con,
      sin,
      deltaCon: con - this.base.saldo,
      deltaSin: sin - this.base.saldo,
      enJuego: con - sin,
      clientesCon: impactoClientes('con'),
      clientesSin: impactoClientes('sin'),
    };
  });

  protected readonly grafica = computed(() => {
    const p = this.puntos();
    const valores = p.flatMap((x) => [x.real, x.con, x.sin].filter((v): v is number => v !== undefined));
    const min = Math.min(...valores);
    const max = Math.max(...valores);
    const pad = (max - min) * 0.12;
    const lo = min - pad;
    const hi = max + pad;
    const x = (i: number) => (i / (p.length - 1)) * W;
    const y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
    const linea = (k: 'real' | 'con' | 'sin') =>
      p
        .map((pt, i) => (pt[k] === undefined ? null : `${x(i).toFixed(1)} ${y(pt[k]!).toFixed(1)}`))
        .filter(Boolean)
        .map((c, i) => (i ? 'L' : 'M') + c)
        .join(' ');
    const futuros = p.map((pt, i) => ({ pt, i })).filter(({ pt }) => pt.con !== undefined);
    const banda =
      futuros.map(({ pt, i }, k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)} ${y(pt.con!).toFixed(1)}`).join(' ') +
      ' ' +
      [...futuros]
        .reverse()
        .map(({ pt, i }) => `L${x(i).toFixed(1)} ${y(pt.sin!).toFixed(1)}`)
        .join(' ') +
      ' Z';
    const ult = p[p.length - 1];
    return {
      real: linea('real'),
      con: linea('con'),
      sin: linea('sin'),
      banda,
      hoyX: (x(MESES_HISTORIA) / W) * 100,
      // Posiciones en % para las etiquetas HTML (no se deforman con el SVG)
      yPct: (v: number) => (y(v) / H) * 100,
      xPct: (i: number) => (x(i) / W) * 100,
      finCon: (y(ult.con!) / H) * 100,
      finSin: (y(ult.sin!) / H) * 100,
      ejeY: [hi, (hi + lo) / 2, lo],
    };
  });

  /** Etiquetas del eje X: primer mes, hoy y último mes, más uno intermedio en cada tramo. */
  protected readonly ejeX = computed(() => {
    const p = this.puntos();
    const ult = p.length - 1;
    const idx = [...new Set([0, Math.round(MESES_HISTORIA / 2), MESES_HISTORIA, Math.round((MESES_HISTORIA + ult) / 2), ult])];
    return idx.map((i) => ({ i, mes: i === MESES_HISTORIA ? 'Hoy' : p[i].mes, pct: (i / ult) * 100 }));
  });

  protected readonly detalle = computed(() => {
    const i = this.foco();
    if (i === null) return null;
    const p = this.puntos()[i];
    const g = this.grafica();
    const v = p.real ?? p.con!;
    return { i, p, left: g.xPct(i), top: g.yPct(v) };
  });

  protected elegirHorizonte(h: Horizonte): void {
    this.horizonte.set(h);
    this.foco.set(null);
  }

  /** Cursor sobre la gráfica: resalta el mes más cercano. */
  protected mover(e: PointerEvent): void {
    const caja = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const n = this.puntos().length - 1;
    const i = Math.round(((e.clientX - caja.left) / caja.width) * n);
    this.foco.set(Math.max(0, Math.min(n, i)));
  }

  /** Flechas izquierda/derecha recorren los meses. */
  protected teclado(e: KeyboardEvent): void {
    const n = this.puntos().length - 1;
    const actual = this.foco() ?? MESES_HISTORIA;
    if (e.key === 'ArrowRight') this.foco.set(Math.min(n, actual + 1));
    else if (e.key === 'ArrowLeft') this.foco.set(Math.max(0, actual - 1));
    else if (e.key === 'Home') this.foco.set(0);
    else if (e.key === 'End') this.foco.set(n);
    else if (e.key === 'Escape') this.foco.set(null);
    else return;
    e.preventDefault();
  }
}
