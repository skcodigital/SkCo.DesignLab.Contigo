import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AvisoStore } from '@core/state/aviso.store';
import { ASESOR_DEL_LAB } from '../../data/contratos-estrategia.mock';
import {
  indiceDeTasa,
  lineasReporte,
  NOTA_PIE_REPORTE,
  PERIODOS_TIR_REPORTE,
  reportePortafolio,
  TITULO_REPORTE,
  type PeriodoTirReporte,
} from '../../logica/estrategia/reporte-portafolio';
import {
  fmtFecha,
  fmtPct,
  fmtPctSigno,
  fmtPesos,
  fmtPesosCorto,
  fmtSobreIpc,
  fmtTasaEA,
  fmtTir,
  fmtTirEA,
  fmtUnidades,
  fmtValorUnidad,
} from '../../logica/portafolios/formato';
import { DatosEstrategia } from '../../state/datos-estrategia';
import { EstrategiaStore } from '../../state/estrategia.store';
import { ReportePdf } from './reporte-pdf';
import { PeriodoPortafolio } from '../../state/periodo-portafolio';
import { PERIODOS } from '../../logica/portafolios/calculos';

/**
 * «Descargar reporte» del paso 2 con el componente de documentos de Portal Contigo (versión light, Figma 35230:48916):
 * tarjeta con el nombre del documento y su periodo, y las acciones descargar, WhatsApp y correo. La descarga arma el
 * reporte de revisión del portafolio (últimos 12 meses) y abre la impresión del navegador («Guardar como PDF»).
 */
@Component({
  selector: 'nc-reporte-portafolio',
  imports: [ReportePdf],
  templateUrl: './reporte-portafolio.html',
  styleUrl: './reporte-portafolio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportePortafolio {
  private readonly datos = inject(DatosEstrategia);
  private readonly store = inject(EstrategiaStore);
  private readonly avisos = inject(AvisoStore);
  private readonly periodoPaso2 = inject(PeriodoPortafolio).periodo;
  /** El título de la tarjeta (el PDF conserva el suyo) */
  protected readonly tituloTarjeta = 'Reporte de la composición actual';

  protected readonly titulo = TITULO_REPORTE;
  protected readonly conPortada = true;
  protected readonly nota = NOTA_PIE_REPORTE;
  protected readonly periodosTir = PERIODOS_TIR_REPORTE;
  protected readonly asesor = ASESOR_DEL_LAB;
  protected readonly cliente = this.datos.cliente.nombre;
  protected readonly f = {
    fecha: fmtFecha,
    pct: fmtPct,
    pctSigno: fmtPctSigno,
    pesos: fmtPesos,
    pesosCorto: fmtPesosCorto,
    sobreIpc: fmtSobreIpc,
    tasaEA: fmtTasaEA,
    tir: fmtTir,
    tirEA: fmtTirEA,
    unidades: fmtUnidades,
    valorUnidad: fmtValorUnidad,
  };

  private readonly contratos = computed(
    () =>
      this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? []).contratos ?? [],
  );
  /** El periodo elegido en la gráfica de «Cómo le fue» (paso 2) */
  private readonly d = computed(() => this.datos.desempeno(this.contratos(), this.periodoPaso2()));
  /**
   * «Últimos 12 meses · del 16 de dic de 2025 al 15 de dic de 2026» (portada y encabezados). Con un rango
   * personalizado no hay nombre: «Del … al …». Antes: siempre «Del … al …».
   */
  protected readonly periodo = computed(() => {
    const { desde, hasta } = this.d();
    if (!desde || !hasta) return '';
    const fechas = `del ${fmtFecha(desde)} al ${fmtFecha(hasta)}`;
    const nombre = PERIODOS.find((x) => x.id === this.periodoPaso2())?.etiqueta;
    return nombre ? `${nombre} · ${fechas}` : `D${fechas.slice(1)}`;
  });
  protected readonly corte = computed(() => this.d().hasta);

  /** Se arma solo al descargar (son varias consultas) */
  protected readonly activo = signal(false);
  private readonly ipc = computed(() => {
    const { desde, hasta } = this.d();
    if (!desde || !hasta) return [];
    const s = this.datos.serieMercado('ind:IPC', desde, hasta);
    // La serie es la inflación anual (en %) de cada día: se lleva a un índice que arranca en 100
    return s.estado === 'ok' ? indiceDeTasa(s.datos.puntos) : [];
  });
  protected readonly r = computed(() => {
    if (!this.activo()) return null;
    const d = this.d();
    const ipc = this.ipc();
    const porPeriodo = Object.fromEntries(
      PERIODOS_TIR_REPORTE.map((p) => [p.id, this.datos.desempeno(this.contratos(), p.id).filas]),
    ) as Record<PeriodoTirReporte, ReturnType<DatosEstrategia['desempeno']>['filas']>;
    return {
      ...reportePortafolio({
        filas: d.filas,
        desde: d.desde,
        hasta: d.hasta,
        clase: this.datos.diagnostico(this.contratos()).clase,
        porPeriodo,
        inflacion: ipc.length > 1 && ipc[0]!.valor > 0 ? ipc.at(-1)!.valor / ipc[0]!.valor - 1 : null,
      }),
      grafica: lineasReporte(d.filas, ipc),
    };
  });

  protected descargar(): void {
    const raiz = document.documentElement;
    const titulo = document.title;
    this.activo.set(true);
    raiz.classList.add('nc-imprimiendo-reporte');
    const fin = () => {
      raiz.classList.remove('nc-imprimiendo-reporte');
      document.title = titulo;
      this.activo.set(false);
      window.removeEventListener('afterprint', fin);
    };
    window.addEventListener('afterprint', fin);
    // Espera a que carguen las imágenes del reporte (el logo de la portada) antes de imprimir: con solo 80 ms el
    // logo no alcanzaba a cargar y la portada salía con el cuadro blanco vacío. Máximo 3 s para no quedarse colgado.
    setTimeout(async () => {
      const imgs = [...document.querySelectorAll<HTMLImageElement>('.rpo-doc img')];
      const listas = Promise.all(imgs.map((i) => (typeof i.decode === 'function' ? i.decode().catch(() => undefined) : undefined)));
      await Promise.race([listas, new Promise((r) => setTimeout(r, 3000))]);
      document.title = `Revisión del portafolio - ${this.cliente}`;
      window.print();
    }, 80);
  }

  /** En el laboratorio no se envía: en Contigo iría al WhatsApp o al correo registrado del cliente */
  protected compartir(canal: 'WhatsApp' | 'correo'): void {
    this.avisos.mostrar(
      `El reporte se enviaría al ${canal} registrado del cliente. En el laboratorio el envío aún no está conectado.`,
    );
  }
}
