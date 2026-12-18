import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  alternarUsada,
  ARIA_NOTAS_CONVERSACION,
  ariaClave,
  AYUDA_CLAVES,
  clavesConversacion,
  etiquetaClave,
  fechaClave,
  gruposDeClaves,
  MAX_NOTAS_CONVERSACION,
  PREPARANDO_CLAVES,
  TITULO_CLAVES,
  TITULO_NOTAS_CONVERSACION,
} from '../../logica/estrategia/parte-conversacion';
import { Cargando } from '../../piezas/cargando/cargando';
import { Etiqueta } from '../../piezas/etiqueta/etiqueta';
import { Seccion } from '../../piezas/seccion/seccion';
import { CasosEstrategia } from '../../state/casos-estrategia';
import { DatosEstrategia } from '../../state/datos-estrategia';
import { EstrategiaStore } from '../../state/estrategia.store';

/**
 * Parte «Conversación» (ParteConversacion de WN): las claves para preparar la conversación, armadas con reglas visibles
 * sobre los datos de las otras partes, agrupadas por tipo, cada una con su fuente, su fecha y si es un dato o una
 * interpretación. El asesor marca las que lleva a la conversación y deja sus notas. No es un guion de venta ni una
 * recomendación. Los valores de Cliente y Alternativas se leen del store.
 */
@Component({
  selector: 'nc-parte-conversacion',
  imports: [Cargando, Seccion, Etiqueta],
  templateUrl: './parte-conversacion.html',
  styleUrl: './parte-conversacion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ParteConversacion {
  private readonly store = inject(EstrategiaStore);
  private readonly datos = inject(DatosEstrategia);
  private readonly casos = inject(CasosEstrategia);

  protected readonly textos = {
    preparando: PREPARANDO_CLAVES,
    titulo: TITULO_CLAVES,
    ayuda: AYUDA_CLAVES,
    notas: TITULO_NOTAS_CONVERSACION,
    ariaNotas: ARIA_NOTAS_CONVERSACION,
  } as const;
  protected readonly soloLectura = this.store.soloLectura;
  /** Con las demoras del prototipo: las claves esperan las posiciones y las alternativas */
  protected readonly consultando = computed(
    () =>
      this.casos.consultando('contratos') ||
      this.casos.consultando('posiciones') ||
      this.casos.consultando('alternativas'),
  );
  protected readonly notas = computed(() => this.store.conversacion().notas ?? '');

  /** Los contratos sobre los que va la conversación: los marcados en Cliente o, sin marcar, los de la misión */
  private readonly contratos = computed(
    () =>
      this.datos.seleccion(this.store.cliente().contratos, this.store.mision()?.contratos ?? [])
        .contratos,
  );

  /** Las claves de cada tipo, en el orden de la parte, listas para pintar */
  protected readonly grupos = computed(() => {
    const usadas = new Set(this.store.conversacion().usadas ?? []);
    const claves = clavesConversacion({
      d: this.datos.alternativas(this.contratos()),
      perfil: this.datos.perfil(),
      cliente: this.store.cliente(),
      alternativas: this.store.alternativas(),
    });
    return gruposDeClaves(claves).map((g) => ({
      tipo: g.tipo,
      titulo: g.titulo,
      claves: g.claves.map((k) => ({
        id: k.id,
        texto: k.texto,
        aria: ariaClave(k),
        etiqueta: etiquetaClave(k),
        cola: `${k.fuente}${fechaClave(k)}`,
        marcada: usadas.has(k.id),
      })),
    }));
  });

  /** Marca o desmarca una clave para llevarla a la conversación */
  protected alternar(id: string): void {
    const v = this.store.conversacion();
    this.store.cambiarConversacion({ ...v, usadas: alternarUsada(v.usadas, id) });
  }

  protected escribirNotas(texto: string): void {
    const v = this.store.conversacion();
    this.store.cambiarConversacion({ ...v, notas: texto.slice(0, MAX_NOTAS_CONVERSACION) });
  }
}
