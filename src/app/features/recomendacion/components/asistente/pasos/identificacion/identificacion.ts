import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TEXTOS_ASISTENTE } from '../../../../constants/textos-asistente';
import { TIPOS_IDENTIFICACION } from '../../../../data/documentos';
import { ASESORES_AGENCIA_RP } from '../../../../data/recomendaciones.mock';
import type { IdentificacionRp } from '../../../../interfaces/recomendacion';
import { AsistenteStore } from '../../../../state/asistente.store';
import { esCiudadValida, filtrarCiudades } from '../../../../utils/municipios';
import { fechaLarga } from '../../../../utils/respuestas-asistente';
import { esCorreoValido } from '../../../../utils/validaciones';
import { RpAutocompletar } from '../../autocompletar/autocompletar';
import { RpIconoAsistente } from '../../icono/icono';

type CampoCorreo = 'fpEmail' | 'clientEmail';

/** Paso 1 · Identificación del asesor, del cliente y de los correos donde llega la evidencia */
@Component({
  selector: 'nc-rp-paso-identificacion',
  imports: [RpAutocompletar, RpIconoAsistente],
  templateUrl: './identificacion.html',
  styleUrl: './identificacion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpPasoIdentificacion {
  protected readonly estado = inject(AsistenteStore);
  protected readonly id = this.estado.identificacion;
  protected readonly tipos = TIPOS_IDENTIFICACION;
  protected readonly asesoresAgencia = ASESORES_AGENCIA_RP;
  protected readonly textos = TEXTOS_ASISTENTE.campos;
  protected readonly buscarCiudad = (termino: string) => filtrarCiudades(termino);
  protected readonly fecha = computed(() => fechaLarga(this.id().fillDate));

  /** «Ciudad» se marca inválida apenas pierde el foco sin un municipio de la lista */
  private readonly ciudadTocada = signal(false);

  protected soloLectura(campo: keyof IdentificacionRp): boolean {
    return this.estado.soloLectura().has(campo);
  }

  /** Borde rojo y mensaje: «Ciudad» al perder el foco; el resto tras intentar avanzar */
  protected invalido(campo: keyof IdentificacionRp): boolean {
    const id = this.id();
    if (campo === 'city') {
      return (this.ciudadTocada() || this.estado.intentoContinuar()) && !esCiudadValida(id.city);
    }
    if (!this.estado.intentoContinuar()) return false;
    const valor = String(id[campo] ?? '').trim();
    if (!valor) return true;
    return (campo === 'fpEmail' || campo === 'clientEmail') && !esCorreoValido(valor);
  }

  protected readonly esOperativa = this.estado.operativa;

  /** El correo de la operativa viene fijo cuando la recomendación la llenó una operativa (o se revisa una enviada) */
  protected readonly correoOperativaFijo = computed(
    () => this.estado.operativa() || (this.estado.revision() && !!this.id().operativeEmail),
  );

  /** Opcional para el asesor: solo se marca si se escribió algo con formato inválido */
  protected readonly correoOperativaInvalido = computed(() => {
    const valor = (this.id().operativeEmail ?? '').trim();
    return !this.correoOperativaFijo() && this.estado.intentoContinuar() && !!valor && !esCorreoValido(valor);
  });

  protected mensajeCorreo(campo: CampoCorreo): string {
    return this.id()[campo].trim() ? this.textos.correoInvalido : this.textos.obligatorio;
  }

  protected cambiar(campo: keyof IdentificacionRp, valor: string): void {
    this.estado.cambiarIdentificacion(campo, valor);
  }

  /** Documento (cliente o asesor): solo dígitos, también al pegar o autocompletar */
  protected cambiarDocumento(
    campo: 'clientDocNumber' | 'advisorDocNumber',
    entrada: HTMLInputElement,
  ): void {
    const limpio = entrada.value.replace(/\D+/g, '');
    entrada.value = limpio;
    this.cambiar(campo, limpio);
  }

  // ── Selector de asesor (operativa) ──
  protected readonly selectorAbierto = signal(false);
  /** Opción resaltada con el teclado o el mouse */
  protected readonly activo = signal(0);

  protected alternarSelector(): void {
    if (this.selectorAbierto()) {
      this.selectorAbierto.set(false);
      return;
    }
    const i = this.asesoresAgencia.findIndex((a) => a.nombre === this.id().advisorName);
    this.activo.set(Math.max(0, i));
    this.selectorAbierto.set(true);
  }

  /** Operativa: elige el asesor de la agencia que revisará y aprobará */
  protected elegirAsesor(nombre: string): void {
    this.estado.asignarAsesor(this.asesoresAgencia.find((a) => a.nombre === nombre) ?? null);
    this.selectorAbierto.set(false);
  }

  /** Flechas para moverse, Enter o espacio para elegir y Escape para cerrar */
  protected teclaSelector(e: KeyboardEvent): void {
    const total = this.asesoresAgencia.length;
    if (!this.selectorAbierto()) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        this.alternarSelector();
      }
      return;
    }
    if (e.key === 'ArrowDown') this.activo.update((i) => Math.min(total - 1, i + 1));
    else if (e.key === 'ArrowUp') this.activo.update((i) => Math.max(0, i - 1));
    else if (e.key === 'Enter' || e.key === ' ') this.elegirAsesor(this.asesoresAgencia[this.activo()].nombre);
    else if (e.key === 'Escape') this.selectorAbierto.set(false);
    else return;
    e.preventDefault();
  }

  /** Se cierra cuando el foco sale del selector */
  protected alSalirSelector(e: FocusEvent): void {
    const destino = e.relatedTarget as Node | null;
    if (!destino || !(e.currentTarget as HTMLElement).contains(destino)) this.selectorAbierto.set(false);
  }

  protected salirDeCiudad(): void {
    this.ciudadTocada.set(true);
  }
}
