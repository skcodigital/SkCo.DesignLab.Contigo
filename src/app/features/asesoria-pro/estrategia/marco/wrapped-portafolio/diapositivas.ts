// Las diapositivas del «Resumen del portafolio»: una presentación para mostrarle al cliente los datos más relevantes de
// Portafolio, uno por pantalla y con su gráfica. Lógica pura: recibe lo que ya calcula el journey (diagnóstico,
// desempeño) y arma textos y datos de las gráficas. Sin I/O.
import { CodigoMercado, relacionesMercado } from '../../logica/estrategia/relacion-mercado';
import type { Diagnostico } from '../../logica/estrategia/diagnostico';
import type { FilaDesempeno } from '../../logica/estrategia/desempeno';
import { segmentosFamilia, type Segmento } from '../../logica/estrategia/diversificacion';
import { fmtFecha, fmtPesosCorto } from '../../logica/portafolios/formato';

export { COLOR_FAMILIA, type Familia, type Segmento } from '../../logica/estrategia/diversificacion';

/** La nota legal de la última diapositiva de las dos presentaciones (la del portafolio y la de la estrategia) */
/** Diapositiva de Liquidez: oculta por decisión de UX (16-dic-2026); para mostrarla, cambiar a true */
export const CON_LIQUIDEZ = false;

export const NOTA_LEGAL_PRESENTACION =
  'Contenido informativo, no es asesoría ni recomendación de Skandia; el cliente asume sus decisiones (Decreto 1239 de 2024 y Circular Externa 014 de 2025). Obligaciones de medio, no de resultado. Vigilado Superintendencia Financiera de Colombia.';

export interface Barra {
  etiqueta: string;
  /** 0–100: largo relativo de la barra */
  largo: number;
  valor: string;
  destacada?: boolean;
  /** Qué saldría (sale) o entraría (entra): cambia el color, nunca rojo ni verde */
  direccion?: 'sale' | 'entra';
}

/** Un segmento de dona con cualquier etiqueta */
export interface SegmentoLibre {
  etiqueta: string;
  pct: number;
  color: string;
}

export interface Kpi {
  etiqueta: string;
  valor: string;
  /** Contexto debajo: el nombre del portafolio, la clase o lo que explica la cifra */
  detalle?: string;
  /** El valor es texto (no una cifra): va más pequeño */
  texto?: boolean;
}

export type Grafica =
  | { tipo: 'kpis'; kpis: Kpi[] }
  | { tipo: 'dona'; segmentos: Segmento[] }
  | { tipo: 'puntos'; pct: number; etiqueta: string }
  | { tipo: 'barras'; barras: Barra[]; leyenda?: string }
  /** Dos barras por fila (a: actual, b: nueva), en 0–100 */
  | { tipo: 'pares'; filas: { etiqueta: string; a: number; b: number }[]; leyendaA: string; leyendaB: string }
  /** Líneas en base 100 con una tabla corta de cifras de cada una */
  | {
      tipo: 'lineas';
      series: { nombre: string; valores: number[]; color: string; punteada?: boolean }[];
      kpis: { etiqueta: string; a: string; b: string }[];
    }
  /** Dos donas lado a lado (actual y nueva) con una leyenda común */
  | {
      tipo: 'donas';
      donas: { titulo: string; detalle: string; segmentos: SegmentoLibre[] }[];
      leyenda: { etiqueta: string; color: string; a: number; b: number }[];
    }
  /** Termómetro de volatilidad: bandas de perfil (posiciones 0–100) y dónde cae cada estrategia */
  | {
      tipo: 'bandas';
      bandas: { etiqueta: string; desde: number; hasta: number; cliente: boolean }[];
      marcas: { nombre: string; valor: string; pos: number; color: string }[];
      notaCliente?: string;
    };

export interface Diapositiva {
  id: 'inicio' | 'composicion' | 'liquidez' | 'concentracion' | 'desempeno' | 'mercado' | 'movimientos' | 'comportamiento' | 'volatilidad' | 'cierre';
  antetitulo: string;
  cifra: string | null;
  titulo: string;
  texto: string;
  grafica: Grafica | null;
  /** Advertencia corta bajo el texto (rentabilidades pasadas) */
  nota?: string;
  /** Advertencia que pide atención (desviación de perfil): con ícono y texto, nunca solo color */
  alerta?: string;
}

export interface EntradaDiapositivas {
  nombre: string;
  diagnostico: Diagnostico;
  desempeno: readonly FilaDesempeno[];
}

const entero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const unDecimal = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
const pct = (v: number) => `${entero.format(v)} %`;
/** «FPV Acciones Global / FPV_GloAcciones» → «FPV Acciones Global» (sin el código técnico) */
const sinCodigo = (n: string) => n.split(' / ')[0];

const NOMBRE_MERCADO: Readonly<Record<CodigoMercado, string>> = {
  SP500: 'S&P 500',
  NASDAQ: 'Nasdaq',
  COLCAP: 'COLCAP',
  TRM: 'Dólar (TRM)',
  DXY: 'Índice del dólar',
  DTF: 'DTF',
  WTI: 'Petróleo WTI',
  US10Y: 'Bonos del Tesoro a 10 años',
};

/** Las diapositivas con dato; las que no tienen información no aparecen */
export function diapositivasDe(e: EntradaDiapositivas): Diapositiva[] {
  const d = e.diagnostico;
  const posiciones = d.pos.posiciones.filter((p) => p.saldo > 0);
  if (!posiciones.length) return [];
  const total = posiciones.reduce((s, p) => s + p.saldo, 0);
  const contratos = new Set(posiciones.map((p) => p.contrato)).size;
  // Saldo por portafolio (un portafolio puede estar en varios contratos)
  const porPortafolio = new Map<string, { nombre: string; saldo: number }>();
  for (const p of posiciones) {
    const id = p.portafolio.toUpperCase();
    const x = porPortafolio.get(id) ?? { nombre: sinCodigo(p.nombre), saldo: 0 };
    x.saldo += p.saldo;
    porPortafolio.set(id, x);
  }
  const portafolios = [...porPortafolio.values()].sort((a, b) => b.saldo - a.saldo);
  const fecha = d.pos.hasta ? fmtFecha(d.pos.hasta) : null;

  const r: Diapositiva[] = [
    {
      id: 'inicio',
      antetitulo: 'Su portafolio hoy',
      cifra: fmtPesosCorto(total),
      titulo: contratos === 1 ? 'es el saldo de su contrato de Multifund' : 'es el saldo de sus contratos de Multifund',
      texto: `Este resumen incluye solo ${contratos === 1 ? 'su contrato' : 'sus contratos'} de Multifund (pensión voluntaria)${fecha ? `, con saldos al ${fecha}` : ''}.`,
      grafica: {
        tipo: 'kpis',
        kpis: [
          { etiqueta: contratos === 1 ? 'contrato de Multifund' : 'contratos de Multifund', valor: String(contratos) },
          { etiqueta: portafolios.length === 1 ? 'portafolio' : 'portafolios', valor: String(portafolios.length) },
        ],
      },
    },
  ];

  // Lo que el cierre resume, una cifra por diapositiva y en el mismo orden
  const resumen: {
    mayor?: { nombre: string; cifra: string };
    clase?: { etiqueta: string; cifra: string };
    resultado?: { ganancia: number; explica: string | null };
    mercado?: string;
  } = {};

  // Concentración (segunda, para entender de una vez la composición actual): cuánto pesa cada portafolio (los 4 mayores y el resto)
  if (portafolios.length) {
    const top = portafolios.slice(0, 4);
    const resto = portafolios.slice(4).reduce((s, p) => s + p.saldo, 0);
    const filas = [...top.map((p) => ({ nombre: p.nombre, saldo: p.saldo })), ...(resto > 0 ? [{ nombre: `Otros ${portafolios.length - 4}`, saldo: resto }] : [])];
    const max = Math.max(...filas.map((f) => f.saldo));
    const pctMayor = (top[0].saldo / total) * 100;
    resumen.mayor = { nombre: top[0].nombre, cifra: pct(pctMayor) };
    r.push({
      id: 'concentracion',
      antetitulo: 'Concentración',
      cifra: pct(pctMayor),
      titulo: `de su saldo está en un solo portafolio: ${top[0].nombre}`,
      texto:
        portafolios.length > 1
          ? `El resto se reparte en ${portafolios.length - 1} ${portafolios.length - 1 === 1 ? 'portafolio más' : 'portafolios más'}.`
          : 'Todo su saldo está en este portafolio.',
      grafica: {
        tipo: 'barras',
        leyenda: '% de su saldo en cada portafolio',
        barras: filas.map((f, i) => ({
          etiqueta: f.nombre,
          largo: (f.saldo / max) * 100,
          valor: pct((f.saldo / total) * 100),
          destacada: i === 0,
        })),
      },
    });
  }

  // En qué está invertido: renta fija, renta variable, liquidez y otros
  const partes = Object.entries(d.clase.partes).filter(([, v]) => v > 0);
  if (partes.length) {
    const segmentos = segmentosFamilia(d.clase);
    const mayor = [...segmentos].filter((s) => s.etiqueta !== 'Sin dato').sort((a, b) => b.pct - a.pct)[0];
    if (mayor) resumen.clase = { etiqueta: mayor.etiqueta.toLowerCase(), cifra: pct(mayor.pct) };
    r.push({
      id: 'composicion',
      antetitulo: 'En qué está invertido',
      cifra: mayor ? pct(mayor.pct) : null,
      titulo: mayor ? `de su saldo está en ${mayor.etiqueta.toLowerCase()}` : 'Así se reparte su saldo',
      texto: 'Así se reparte su saldo según las fichas técnicas de sus portafolios.',
      grafica: { tipo: 'dona', segmentos },
    });

    const liquidez = d.clase.partes['liquidez'] ?? 0;
    if (CON_LIQUIDEZ) r.push({
      id: 'liquidez',
      antetitulo: 'Liquidez',
      cifra: pct(liquidez),
      titulo: 'de su saldo está en liquidez',
      texto:
        liquidez >= 1
          ? `De cada $100 que tiene invertidos, unos $${entero.format(liquidez)} están en liquidez. Revisemos juntos si esta proporción va con sus objetivos y con el tiempo que tiene para invertir.`
          : 'Casi nada de su saldo está en liquidez.',
      grafica: { tipo: 'puntos', pct: liquidez, etiqueta: 'Cada punto es el 1 % de su saldo' },
    });
  }

  // Cómo le fue en los últimos 12 meses: ganancia por portafolio
  const conGanancia = e.desempeno.filter((f) => f.ganancia !== null);
  if (conGanancia.length) {
    const ganancia = conGanancia.reduce((s, f) => s + (f.ganancia ?? 0), 0);
    const mejor = [...e.desempeno].filter((f) => f.tirPct !== null).sort((a, b) => (b.tirPct ?? 0) - (a.tirPct ?? 0))[0];
    const filas = [...conGanancia].sort((a, b) => (b.ganancia ?? 0) - (a.ganancia ?? 0)).slice(0, 5);
    const max = Math.max(...filas.map((f) => Math.abs(f.ganancia ?? 0)), 1);
    // Lo que explica el resultado: con pérdida, el portafolio que más perdió; con ganancia, el más rentable
    const peor = [...conGanancia].sort((a, b) => (a.ganancia ?? 0) - (b.ganancia ?? 0))[0];
    resumen.resultado = {
      ganancia,
      explica:
        ganancia < 0 && peor && (peor.ganancia ?? 0) < 0
          ? `La mayor parte en ${sinCodigo(peor.nombre)}`
          : mejor
            ? `Más rentable: ${sinCodigo(mejor.nombre)}`
            : null,
    };
    r.push({
      id: 'desempeno',
      antetitulo: 'Cómo le fue · últimos 12 meses',
      cifra: fmtPesosCorto(ganancia),
      titulo: ganancia >= 0 ? 'de ganancia en sus portafolios' : 'de pérdida en sus portafolios',
      texto: mejor
        ? `${sinCodigo(mejor.nombre)} fue el de mayor rentabilidad: ${unDecimal.format(mejor.tirPct ?? 0)} % EA.`
        : 'No tenemos la rentabilidad de cada portafolio en este periodo.',
      nota: 'Las rentabilidades pasadas no garantizan rentabilidades futuras.',
      grafica: {
        tipo: 'barras',
        leyenda: 'Ganancia de cada portafolio',
        barras: filas.map((f) => ({
          etiqueta: sinCodigo(f.nombre),
          largo: (Math.abs(f.ganancia ?? 0) / max) * 100,
          valor: fmtPesosCorto(f.ganancia),
          destacada: mejor ? f.id === mejor.id : false,
        })),
      },
    });
  }

  // El mercado que más lo toca: su exposición y los indicadores que la siguen
  const x = d.exposicion;
  const relaciones = x ? relacionesMercado(x) : [];
  if (x && relaciones.length) {
    const top = [...relaciones].sort((a, b) => b.pct - a.pct)[0];
    const mismos = relaciones.filter((y) => y.razon === top.razon).map((y) => NOMBRE_MERCADO[y.indicador]);
    resumen.mercado = mismos.join(' y ');
    const filas = [
      { etiqueta: 'En el exterior', v: x.exterior },
      { etiqueta: 'Renta variable internacional', v: x.rentaVariableInternacional },
      { etiqueta: 'Renta fija colombiana', v: x.rentaFijaLocal },
      { etiqueta: 'Acciones de Colombia', v: x.accionesColombia },
    ].filter((f) => f.v >= 1);
    r.push({
      id: 'mercado',
      antetitulo: 'El mercado que más lo toca',
      cifra: null,
      titulo: mismos.join(' y '),
      texto: `${top.razon}: cuando estos indicadores se mueven, se nota en su saldo.`,
      grafica: filas.length
        ? {
            tipo: 'barras',
            leyenda: '% de su saldo expuesto',
            barras: filas.map((f) => ({ etiqueta: f.etiqueta, largo: f.v, valor: pct(f.v) })),
          }
        : null,
    });
  }

  // Cierre: la historia de la presentación en una pantalla, una cifra por diapositiva y con su contexto
  const kpis: Kpi[] = [
    {
      etiqueta: 'Saldo en Multifund',
      valor: fmtPesosCorto(total),
      detalle: `${contratos} ${contratos === 1 ? 'contrato' : 'contratos'} · ${portafolios.length} ${portafolios.length === 1 ? 'portafolio' : 'portafolios'}`,
    },
  ];
  if (resumen.mayor)
    kpis.push({ etiqueta: 'En su portafolio mayor', valor: resumen.mayor.cifra, detalle: resumen.mayor.nombre });
  if (resumen.clase)
    // Igual que la diapositiva de composición: «62 % de su saldo está en renta variable»
    kpis.push({ etiqueta: 'En qué está invertido', valor: resumen.clase.cifra, detalle: `de su saldo está en ${resumen.clase.etiqueta}` });
  if (resumen.resultado) {
    const g = resumen.resultado.ganancia;
    kpis.push({
      etiqueta: g < 0 ? 'Pérdida en 12 meses' : 'Ganancia en 12 meses',
      valor: fmtPesosCorto(Math.abs(g)),
      ...(resumen.resultado.explica ? { detalle: resumen.resultado.explica } : {}),
    });
  }
  if (resumen.mercado) kpis.push({ etiqueta: 'El mercado que más lo toca', valor: resumen.mercado, texto: true });
  r.push({
    id: 'cierre',
    antetitulo: 'En resumen',
    cifra: null,
    titulo: 'Con esto en mente, hablemos de su estrategia',
    texto: `Incluye solo ${contratos === 1 ? 'su contrato' : 'sus contratos'} de Multifund. Información para orientar la conversación: no es una recomendación personalizada ni una orden.`,
    grafica: { tipo: 'kpis', kpis },
    nota: NOTA_LEGAL_PRESENTACION,
  });
  return r;
}
