import { RECOMENDACIONES_MOCK } from '../data/recomendaciones.mock';
import type { DistribucionRp, RecomendacionRp } from '../interfaces/recomendacion';
import { datosDetalle } from './detalle-datos';
import {
  armarDistribucion,
  COLORES_DONA,
  LIMITE_VISTA_PREVIA,
  opcionesDona,
  tooltipDona,
  visibles,
} from './detalle-distribucion';

const porId = (id: string): RecomendacionRp => RECOMENDACIONES_MOCK.find((r) => r.id === id)!;

const vacia: DistribucionRp = {
  fvpSelection: [],
  ficSelection: [],
  otherProducts: [],
  linkageScope: 'both',
  otherFicProducts: [],
  specificNames: {},
  integralAnalysis: {},
  integralJustification: '',
  requirementChecks: {},
};

describe('armarDistribucion', () => {
  it('sin distribución no hay FVP ni FIC', () => {
    expect(armarDistribucion(null)).toEqual({ fvp: [], fic: [] });
  });

  it('ordena el FVP de mayor a menor, con los colores de producción en orden', () => {
    const { fvp } = armarDistribucion({
      ...vacia,
      fvpSelection: [
        { id: 'A', name: 'Fondo A', value: '20' },
        { id: 'B', name: 'Fondo B', value: '50' },
        { id: 'C', name: 'Fondo C', value: '30' },
      ],
    });
    expect(fvp).toEqual([
      { nombre: 'Fondo B', valor: 50, color: '#A1DD70' },
      { nombre: 'Fondo C', valor: 30, color: '#A4D7E1' },
      { nombre: 'Fondo A', valor: 20, color: '#63AABC' },
    ]);
  });

  it('suma los productos fuera de catálogo con porcentaje y nombre, y descarta los de 0 o sin número', () => {
    const { fvp } = armarDistribucion({
      ...vacia,
      fvpSelection: [
        { id: 'A', name: '', value: '60' },
        { id: 'B', name: 'Fondo B', value: '0' },
      ],
      otherProducts: [
        { fundName: 'Otro con %', percentage: '40', classification: 'Simple' },
        { fundName: '   ', percentage: '10', classification: 'Simple' },
        { fundName: 'Sin %', percentage: '', classification: 'Simple' },
      ],
    });
    // Sin nombre se muestra el id
    expect(fvp.map((p) => [p.nombre, p.valor])).toEqual([
      ['A', 60],
      ['Otro con %', 40],
    ]);
  });

  it('los colores vuelven a empezar después del vigésimo', () => {
    const fvpSelection = Array.from({ length: 22 }, (_, i) => ({
      id: `F${i}`,
      name: `F${i}`,
      value: String(30 - i),
    }));
    const { fvp } = armarDistribucion({ ...vacia, fvpSelection });
    expect(fvp[20].color).toBe(COLORES_DONA[0]);
    expect(fvp[21].color).toBe(COLORES_DONA[1]);
  });

  it('el FIC lista los vinculados y después los fuera de catálogo con nombre', () => {
    const { fic } = armarDistribucion({
      ...vacia,
      ficSelection: [
        { id: '2010U', name: 'FIC Skandia Efectivo', value: true },
        { id: 'FOMONE', name: 'FIC Skandia Monetario', value: false },
      ],
      otherFicProducts: [
        { fundName: 'FIC fuera de catálogo', percentage: '', classification: 'Simple' },
        { fundName: '', percentage: '', classification: 'Simple' },
      ],
    });
    expect(fic).toEqual(['FIC Skandia Efectivo', 'FIC fuera de catálogo']);
  });

  it('con los datos de ejemplo: la mezcla Paciente de Óscar suma 100 en 11 portafolios', () => {
    const { fvp, fic } = armarDistribucion(porId('rp-0001').respuestas.distribution);
    expect(fvp).toHaveLength(11);
    expect(fvp.reduce((s, p) => s + p.valor, 0)).toBeCloseTo(100);
    expect(fic).toEqual([]);
  });

  it('con los datos de ejemplo: la persona jurídica tiene más de 5 en FVP y en FIC', () => {
    const { fvp, fic } = armarDistribucion(porId('rp-0103').respuestas.distribution);
    expect(fvp.length).toBeGreaterThan(LIMITE_VISTA_PREVIA);
    expect(fic.length).toBeGreaterThan(LIMITE_VISTA_PREVIA);
    expect(fic.at(-1)).toBe('FIC Liquidez Empresarial');
  });
});

describe('«Ver más»', () => {
  it('recorta a los primeros 5 hasta que se piden todos', () => {
    const lista = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    expect(visibles(lista, false)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(visibles(lista, true)).toEqual(lista);
    expect(visibles(['a', 'b'], false)).toEqual(['a', 'b']);
  });
});

describe('dona', () => {
  it('anillo del 50 al 90 %, sin etiquetas y con el color de cada porción', () => {
    const opciones = opcionesDona([{ nombre: 'Skandia PRO', valor: 60, color: '#A1DD70' }]) as {
      tooltip: { trigger: string };
      series: { type: string; radius: string[]; label: { show: boolean }; data: unknown[] }[];
    };
    expect(opciones.tooltip.trigger).toBe('item');
    expect(opciones.series[0].type).toBe('pie');
    expect(opciones.series[0].radius).toEqual(['50%', '90%']);
    expect(opciones.series[0].label.show).toBe(false);
    expect(opciones.series[0].data).toEqual([
      { name: 'Skandia PRO', value: 60, itemStyle: { color: '#A1DD70' } },
    ]);
  });

  it('el tooltip muestra el punto, el nombre y el porcentaje', () => {
    expect(tooltipDona({ marker: '<i></i>', name: 'Skandia PRO', value: 21.5 })).toBe(
      '<i></i> Skandia PRO: 21.5%',
    );
  });
});

describe('datos del detalle', () => {
  it('finalizada y aceptada', () => {
    expect(datosDetalle(porId('rp-0001'), '-0500')).toEqual({
      nombreCliente: 'Óscar Camilo Hernández Ramírez',
      folio: 'RP-2026-000412',
      esBorrador: false,
      fechaCreacion: '9 de septiembre de 2026 • 10:12 a. m.',
      resultado: 'Aceptó recomendación',
      perfil: 'Observador',
      categoria: 'Cliente inversionista',
      mezcla: 'PACIENTE',
    });
  });

  it('un borrador a medias deja vacíos los pasos que faltan y la mezcla en «-»', () => {
    const d = datosDetalle(porId('rp-0102'));
    expect(d.esBorrador).toBe(true);
    expect(d.resultado).toBe('Fast Track');
    expect(d.perfil).toBe('');
    expect(d.categoria).toBe('');
    expect(d.mezcla).toBe('-');
  });

  it('FastTrack no tiene decisión ni mezcla', () => {
    const d = datosDetalle(porId('rp-0101'));
    expect(d.resultado).toBe('Fast Track');
    expect(d.mezcla).toBe('-');
  });
});
