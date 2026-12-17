import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { Icono } from '../../../components/icono/icono';
import { ESTADO_OBJETIVO_CLIENTE, type EstadoObjetivoCliente } from '../../constants/textos';
import type { ObjetivoRevision } from '../../interfaces/valores';
import { CONFIRMACIONES } from '../../logica/estrategia/claves';
import {
  type ObjetivoRegistrado,
  registradosActivos,
} from '../../logica/estrategia/objetivo-revision';
import {
  alternarConfirmado,
  CONSULTANDO_RECOMENDACIONES,
  filasContratos,
  MAX_NOTA_CLIENTE,
  saldoMarcado,
  TEXTOS_PARTE_CLIENTE,
} from '../../logica/estrategia/parte-cliente';
import { Aviso } from '../../piezas/aviso/aviso';
import { Cargando } from '../../piezas/cargando/cargando';
import { Fuente } from '../../piezas/fuente/fuente';
import { Seccion } from '../../piezas/seccion/seccion';
import { SinDato } from '../../piezas/sin-dato/sin-dato';
import { CasosEstrategia } from '../../state/casos-estrategia';
import { DatosEstrategia } from '../../state/datos-estrategia';
import { EstrategiaStore } from '../../state/estrategia.store';
import { ObjetivoRevision as ObjetivoRevisionComp } from './objetivo-revision/objetivo-revision';
import { FichasContrato } from './fichas-contrato/fichas-contrato';
import { UltimaRecomendacion } from './ultima-recomendacion/ultima-recomendacion';

/**
 * Los objetivos que el cliente ya tiene registrados. Como en el prototipo de diseño del laboratorio de Lovable, Contigo
 * no entrega ninguno para este cliente: la parte ofrece crear uno con él.
 */
const OBJETIVOS_REGISTRADOS: readonly ObjetivoRegistrado[] = [];

/**
 * Parte «Cliente» del journey de estrategia (ParteCliente de Wealth Navigator): los contratos que tiene en Skandia con
 * un check para llevar a la conversación (obligatorias y cesantías se ven pero no se marcan), su última Recomendación
 * Profesional en una línea con las anteriores a un clic, el objetivo del cliente (por ahora «Muy pronto») y lo que el
 * asesor confirma con el cliente.
 */
@Component({
  selector: 'nc-parte-cliente',
  imports: [
    Aviso,
    Cargando,
    Fuente,
    Icono,
    ObjetivoRevisionComp,
    Seccion,
    FichasContrato,
    SinDato,
    UltimaRecomendacion,
  ],
  templateUrl: './parte-cliente.html',
  styleUrl: './parte-cliente.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParteCliente {
  /** «Confirmar con el cliente» se omite por ahora */
  protected readonly mostrarConfirmar = false;
  /**
   * «Objetivo del cliente» (ESTADO_OBJETIVO_CLIENTE en constants/textos.ts): por ahora 'muy-pronto', solo el aviso.
   * Con 'activo' vuelve el componente completo (solo para la conversación); con 'oculto' la sección no aparece
   */
  readonly estadoObjetivo = input<EstadoObjetivoCliente>(ESTADO_OBJETIVO_CLIENTE);
  private readonly store = inject(EstrategiaStore);
  private readonly datos = inject(DatosEstrategia);
  private readonly casos = inject(CasosEstrategia);

  protected readonly textos = TEXTOS_PARTE_CLIENTE;
  protected readonly consultandoRecomendaciones = CONSULTANDO_RECOMENDACIONES;
  protected readonly confirmaciones = CONFIRMACIONES;
  protected readonly maxNota = MAX_NOTA_CLIENTE;
  protected readonly hoy = this.datos.hoy;
  protected readonly registrados = registradosActivos(OBJETIVOS_REGISTRADOS);

  protected readonly soloLectura = this.store.soloLectura;
  protected readonly valor = this.store.cliente;

  private readonly pos = computed(() => this.datos.posiciones());
  /** Con las demoras del prototipo: los contratos y el perfil se consultan a la vez y llegan cada uno a su tiempo */
  protected readonly consultandoContratos = computed(() => this.casos.consultando('contratos'));
  protected readonly consultandoPerfil = computed(() => this.casos.consultando('perfil'));
  protected readonly perfil = computed(() =>
    this.consultandoPerfil() ? null : this.datos.perfil(),
  );
  private readonly seleccion = computed(() =>
    this.datos.seleccion(this.valor().contratos, this.store.mision()?.contratos ?? []),
  );
  /** Los contratos que van a la conversación */
  protected readonly marcados = computed(() => this.seleccion().contratos ?? []);

  /** El mensaje si la lista de contratos no llegó */
  protected readonly errorContratos = computed(() => {
    const c = this.pos().contratos;
    return c?.estado === 'error' ? this.textos.textoErrorContratos(c.mensaje) : null;
  });
  private readonly todas = computed(() => filasContratos(this.pos(), this.perfil()));
  /** Solo los contratos de Multifund (MFUND): las obligatorias y las cesantías no se muestran en Opciones */
  protected readonly filas = computed(() =>
    this.todas().filter((f) => /^MFUND/i.test(f.producto.trim())),
  );
  /** Sin contratos de Multifund: si Contigo entregó otros, lo dice así y no como si no hubiera ninguno */
  protected readonly textoSinFilas = computed(() =>
    this.todas().length ? this.textos.sinMultifund : this.textos.sinContratos,
  );
  /** Pide marcar un contrato solo si hay alguno que el journey pueda trabajar */
  protected readonly pedirMarca = computed(
    () => !this.marcados().length && this.filas().some((f) => f.seleccionable),
  );
  protected readonly hasta = computed(() => this.pos().hasta);
  /** Saldo de los contratos marcados, para el avance del objetivo */
  protected readonly saldo = computed(() => saldoMarcado(this.pos(), this.marcados()));
  protected readonly confirmados = computed(() => new Set(this.valor().confirmados ?? []));

  constructor() {
    // La selección inicial (los de la misión) queda guardada: es lo que se consideró en la conversación
    effect(() => {
      const inicial = this.seleccion().contratos;
      const v = this.valor();
      if (this.soloLectura() || v.contratos || !inicial) return;
      untracked(() => this.store.cambiarCliente({ ...v, contratos: inicial }));
    });
  }

  protected cambiarContratos(contratos: string[]): void {
    this.store.cambiarCliente({ ...this.valor(), contratos });
  }

  protected cambiarObjetivo(objetivo: ObjetivoRevision | null): void {
    this.store.cambiarCliente({ ...this.valor(), objetivo });
  }

  protected alternar(id: string): void {
    const v = this.valor();
    this.store.cambiarCliente({ ...v, confirmados: alternarConfirmado(v.confirmados, id) });
  }

  protected escribirNota(e: Event): void {
    const el = e.target as HTMLTextAreaElement;
    this.store.cambiarCliente({
      ...this.valor(),
      notaCliente: el.value.slice(0, MAX_NOTA_CLIENTE),
    });
  }
}
