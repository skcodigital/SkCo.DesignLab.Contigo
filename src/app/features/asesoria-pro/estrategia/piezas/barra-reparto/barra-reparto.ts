import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { fmtP0 } from '../../logica/portafolios/analisis-ficha';
import { FONDO_SIN_FICHA, fondoRayas } from '../../logica/portafolios/colores';
import { categoriasDe, DimensionComposicion } from '../../logica/portafolios/composicion-cliente';
import { Reparto } from '../../logica/estrategia/reparto';

interface ParteBarra {
  id: string;
  nombre: string;
  pct: number;
  fondo: string;
  texto: string;
}

/**
 * Barra apilada de una composición (por clase, calidad, zona o moneda), con la parte «sin el dato» rayada en gris al
 * final y la leyenda con los porcentajes. `compacta`: sin leyenda.
 */
@Component({
  selector: 'nc-es-barra-reparto',
  templateUrl: './barra-reparto.html',
  styleUrl: './barra-reparto.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarraReparto {
  readonly reparto = input.required<Reparto>();
  readonly dimension = input.required<DimensionComposicion>();
  readonly etiqueta = input.required<string>();
  readonly compacta = input(false);

  protected readonly partes = computed<ParteBarra[]>(() => {
    const r = this.reparto();
    const partes: ParteBarra[] = categoriasDe(this.dimension())
      .map((c) => ({
        id: c.id,
        nombre: c.nombre,
        pct: r.partes[c.id] ?? 0,
        fondo: c.rayas ? fondoRayas(c.rayas) : c.color,
        texto: '',
      }))
      .filter((c) => c.pct >= 0.5)
      .map((c) => ({ ...c, texto: `${c.nombre}: ${fmtP0(c.pct)}` }));
    if (r.sinDato >= 0.5)
      partes.push({
        id: 'sin-dato',
        nombre: 'Sin el dato',
        pct: r.sinDato,
        fondo: FONDO_SIN_FICHA,
        texto: `Sin el dato: ${fmtP0(r.sinDato)}`,
      });
    return partes;
  });

  protected readonly lectura = computed(
    () =>
      `${this.etiqueta()}: ${this.partes()
        .map((p) =>
          p.id === 'sin-dato' ? `sin el dato ${fmtP0(p.pct)}` : `${p.nombre} ${fmtP0(p.pct)}`,
        )
        .join(', ')}`,
  );

  protected readonly fmt = fmtP0;
}
