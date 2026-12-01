import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TEXTOS_ASISTENTE } from '../../../../constants/textos-asistente';
import { TIPOS_IDENTIFICACION } from '../../../../data/documentos';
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

  protected salirDeCiudad(): void {
    this.ciudadTocada.set(true);
  }
}
