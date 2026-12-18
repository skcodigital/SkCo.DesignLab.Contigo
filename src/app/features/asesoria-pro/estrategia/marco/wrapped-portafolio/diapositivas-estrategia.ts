// Las diapositivas del «Resumen de la estrategia»: la estrategia nueva frente a la actual, una idea por pantalla, para
// mostrársela al cliente en el paso 3. Lógica pura: recibe lo que ya calcula el resultado de la propuesta (composición,
// movimientos y la simulación con datos pasados) y arma textos y gráficas. Sin I/O.
import type { ComposicionCliente } from '../../logica/portafolios/composicion-cliente';
import type { Movimientos } from '../../logica/estrategia/movimientos';
import type { MetricasHistorico, Punto } from '../../logica/estrategia/historico';
import {
  cambioMovimiento,
  filasClaseComparada,
  lecturaDistribucion,
  nombrePerfilBanda,
  resumenMovimientos,
} from '../../logica/estrategia/comparacion';
import type { LecturaPerfil } from '../../logica/estrategia/perfil-volatilidad';
import { BANDAS_PERFIL, perfilDeVolatilidad } from '../../logica/portafolios/volatilidad';
import { fmtFecha, fmtPesosCorto } from '../../logica/portafolios/formato';
import { COLOR_FAMILIA, familiaDe, ORDEN, type Familia } from '../../logica/estrategia/diversificacion';
import { SIN_FICHA } from '../../logica/portafolios/composicion-cliente';
import { NOTA_LEGAL_PRESENTACION, type Barra, type Diapositiva, type Grafica } from './diapositivas';
import type { Pesos } from '../../logica/estrategia/propuesta';

export interface EntradaEstrategia {
  tituloHoy: string;
  titulo: string;
  compHoy: ComposicionCliente;
  compPropuesta: ComposicionCliente;
  /** null en los aportes futuros (no cambia lo invertido) */
  mov: Movimientos | null;
  nombres: (id: string) => string;
  /** Pesos de hoy y de la nueva (en aportes futuros, cómo se reparten los aportes) */
  pesosHoy: Pesos;
  pesosNueva: Pesos;
  /** Las dos líneas en base 100 desde el mismo inicio; vacías si la simulación no se armó */
  serieHoy: readonly Punto[];
  seriePropuesta: readonly Punto[];
  metricasHoy: MetricasHistorico | null;
  metricasPropuesta: MetricasHistorico | null;
  /** La estrategia nueva frente al perfil del cliente */
  lectura: LecturaPerfil;
  /** Alertar si no corresponde al perfil (Autogestión sí; las mezclas Invested las arma Skandia por perfil) */
  alertar: boolean;
  /** «en los últimos 3 años», «entre el 1 ene 2023 y el 31 dic 2025» */
  periodo: string;
  camino: 'autogestion' | 'invested';
}

/** Leyenda fija bajo cada diapositiva */
export const LEYENDA_RESUMEN_ESTRATEGIA =
  'Simulación con datos pasados para la conversación. No es una recomendación ni una proyección; la rentabilidad pasada no garantiza rentabilidades futuras.';

/** Lo que dice el cierre según el camino */
export const CIERRE_CAMINO = {
  autogestion:
    'Con Autogestión el cliente decide: es un servicio de sólo ejecución, sin Recomendación Profesional ni análisis de conveniencia de Skandia.',
  invested: 'La Estrategia Invested se asigna con una Recomendación Profesional de Skandia.',
} as const;

/** La nota legal del cierre: la misma de la presentación del portafolio */
export const NOTA_LEGAL_RESUMEN = NOTA_LEGAL_PRESENTACION;

export const ALERTA_DESVIACION =
  'Esta estrategia no corresponde a su perfil de inversionista. Revísenla juntos: si el cliente decide seguir con ella, lo hace por decisión expresa y queda registrado.';

export const TITULO_RESUMEN_ESTRATEGIA = 'Ver los resultados de la nueva estrategia';
/** Bajo «Continuar» mientras no se han visto los resultados */
export const PENDIENTE_RESULTADOS = 'Ve los resultados de la nueva estrategia para continuar.';
export const AYUDA_RESUMEN_ESTRATEGIA = 'Una presentación de la estrategia nueva frente a la actual para mostrarle a tu cliente';
export const SIN_DATOS_ESTRATEGIA = {
  titulo: 'Aún no hay estrategia para comparar',
  texto: 'Arma la estrategia nueva en el monitor para ver la presentación.',
};

/** En oscuro, la presentación cambia --wr-actual por un tono más claro de la paleta (c05) */
export const COLOR_ACTUAL = 'var(--wr-actual, var(--sk-charts-c08, #6a7491))';
export const COLOR_NUEVA = 'var(--sk-charts-c03, #60a9a6)';

const entero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const unDecimal = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
const pctEntero = (v: number) => `${entero.format(v)} %`;
const pctUno = (v: number) => `${unDecimal.format(v * 100)} %`;
const signo = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${unDecimal.format(Math.abs(v) * 100)} %`;
const sinCodigo = (n: string) => n.split(' / ')[0];

const NOTA_PASADO =
  'Simulación con valores de unidad pasados y rebalanceo mensual. Rentabilidades pasadas no garantizan rentabilidades futuras.';

/** Las diapositivas con dato: portada, composición, qué sale y qué entra, comportamiento, volatilidad y perfil, y cierre */
export function diapositivasEstrategia(e: EntradaEstrategia): Diapositiva[] {
  const out: Diapositiva[] = [];
  const conPeso = (m: Movimientos | null, lado: 'hoy' | 'despues') =>
    m ? m.filas.filter((f) => f[lado] > 0).length : null;

  // Portada
  const nHoy = conPeso(e.mov, 'hoy') ?? Object.values(e.pesosHoy).filter((p) => p > 0).length;
  const nNueva = conPeso(e.mov, 'despues') ?? Object.values(e.pesosNueva).filter((p) => p > 0).length;
  const aportes = !e.mov;
  out.push({
    id: 'inicio',
    antetitulo: 'Estrategia nueva vs actual',
    cifra: null,
    titulo: 'Así cambiaría su estrategia',
    nota: 'Simulación para la conversación, no una recomendación.',
    texto: aportes
      ? 'Comparamos cómo está repartido hoy (eso no cambia) con cómo se repartirían sus próximos aportes, en qué quedarían invertidos y cómo se habrían comportado.'
      : 'Comparamos lo que tiene hoy con la estrategia nueva: en qué quedaría invertido, qué se movería entre portafolios y cómo se habría comportado.',
    grafica: donasPortada(
      e.pesosHoy,
      e.pesosNueva,
      e.nombres,
      aportes ? 'Lo que tiene hoy' : 'Estrategia actual',
      aportes ? 'Sus próximos aportes' : 'Estrategia nueva',
      nHoy,
      nNueva,
    ),
  });

  // En qué quedaría invertido: por grandes grupos (renta fija, renta variable, liquidez…), sencilla como la diapositiva
  // de composición de la presentación del portafolio («62 % de su saldo está en renta variable»)
  const porFamilia = new Map<Familia, { hoy: number; despues: number }>();
  for (const c of filasClaseComparada(e.compHoy, e.compPropuesta)) {
    const f: Familia = c.id === SIN_FICHA ? 'Sin dato' : familiaDe(c.id);
    const v = porFamilia.get(f) ?? { hoy: 0, despues: 0 };
    porFamilia.set(f, { hoy: v.hoy + c.hoy, despues: v.despues + c.despues });
  }
  const familias = ORDEN.filter((f) => {
    const v = porFamilia.get(f);
    return !!v && (v.hoy >= 0.005 || v.despues >= 0.005);
  }).map((f) => ({ nombre: f, ...porFamilia.get(f)! }));
  if (familias.length) {
    const mayor = [...familias].filter((f) => f.nombre !== 'Sin dato').sort((a, b) => b.despues - a.despues)[0];
    const nueva = aportes ? 'sus próximos aportes' : 'la estrategia nueva';
    out.push({
      id: 'composicion',
      antetitulo: 'En qué quedaría invertido',
      cifra: mayor ? pctEntero(mayor.despues * 100) : null,
      titulo: mayor
        ? `${aportes ? 'de sus próximos aportes iría' : 'de su saldo quedaría'} en ${mayor.nombre.toLowerCase()}`
        : 'Así se repartiría su saldo',
      texto: mayor
        ? `Hoy tiene ${pctEntero(mayor.hoy * 100)} en ${mayor.nombre.toLowerCase()}. Así se repartiría con ${nueva} frente a ${aportes ? 'lo que tiene hoy' : 'la actual'}.`
        : `Así se repartiría con ${nueva} frente a ${aportes ? 'lo que tiene hoy' : 'la actual'}.`,
      // Dos donas como la de composición (actual y nueva), con los colores de los grandes grupos
      grafica: {
        tipo: 'donas',
        donas: (['hoy', 'despues'] as const).map((lado) => {
          const top = [...familias].filter((f) => f.nombre !== 'Sin dato').sort((a, b) => b[lado] - a[lado])[0];
          return {
            titulo: lado === 'hoy' ? (aportes ? 'Lo que tiene hoy' : 'Estrategia actual') : aportes ? 'Sus próximos aportes' : 'Estrategia nueva',
            detalle: top ? `${pctEntero(top[lado] * 100)} en ${top.nombre.toLowerCase()}` : '',
            segmentos: familias
              .filter((f) => f[lado] > 0)
              .map((f) => ({ etiqueta: f.nombre, pct: f[lado] * 100, color: COLOR_FAMILIA[f.nombre] })),
          };
        }),
        leyenda: familias.map((f) => ({ etiqueta: f.nombre, color: COLOR_FAMILIA[f.nombre], a: f.hoy * 100, b: f.despues * 100 })),
      },
      nota: 'Según las fichas técnicas de los portafolios.',
    });
  }

  // Qué saldría y qué entraría
  if (e.mov) {
    const filas = e.mov.filas.filter((f) => f.cambio !== 0);
    const max = Math.max(1, ...filas.map((f) => Math.abs(f.cambio)));
    const barras: Barra[] = filas.slice(0, 6).map((f) => {
      const c = cambioMovimiento(f);
      return {
        etiqueta: sinCodigo(e.nombres(f.id)),
        largo: (Math.abs(f.cambio) / max) * 100,
        valor: c.texto.replace(/^(Saldrían|Entrarían) /, c.direccion === 'sale' ? '−' : '+'),
        direccion: c.direccion ?? undefined,
      };
    });
    out.push({
      id: 'movimientos',
      antetitulo: 'Qué saldría y qué entraría',
      cifra: filas.length ? fmtPesosCorto(e.mov.sale) : null,
      titulo: filas.length ? 'se moverían entre portafolios' : 'No se movería plata',
      texto: resumenMovimientos(e.mov),
      grafica: barras.length
        ? {
            tipo: 'barras',
            barras,
            leyenda: `Sale (−) de la estrategia actual · Entra (+) a la nueva${filas.length > 6 ? ' · los 6 cambios más grandes' : ''}`,
          }
        : null,
      nota: 'Montos aproximados con el saldo de hoy; sin costos de traslado, retenciones ni impuestos.',
    });
  }

  // Cómo se habría comportado
  const a = e.metricasHoy;
  const b = e.metricasPropuesta;
  if (a && b && e.serieHoy.length > 1 && e.seriePropuesta.length > 1) {
    const dif = b.acumulada - a.acumulada;
    const kpis = [
      { etiqueta: 'Rentabilidad acumulada', a: pctUno(a.acumulada), b: pctUno(b.acumulada) },
      ...(a.caida && b.caida
        ? [{ etiqueta: 'Mayor caída', a: pctUno(-Math.abs(a.caida.caida)), b: pctUno(-Math.abs(b.caida.caida)) }]
        : []),
    ];
    out.push({
      id: 'comportamiento',
      antetitulo: 'Cómo se habría comportado',
      cifra: signo(dif),
      titulo:
        Math.abs(dif) < 0.0005
          ? 'Las dos habrían terminado casi igual'
          : `${dif > 0 ? 'más' : 'menos'} que la actual en el periodo`,
      texto: `Si las dos estrategias hubieran arrancado con lo mismo el ${fmtFecha(a.desde)}, al ${fmtFecha(a.hasta)} la nueva habría rendido ${pctUno(b.acumulada)} frente a ${pctUno(a.acumulada)} de la actual.`,
      nota: NOTA_PASADO,
      grafica: {
        tipo: 'lineas',
        series: [
          { nombre: e.tituloHoy === 'Hoy' ? 'Estrategia actual' : e.tituloHoy, valores: e.serieHoy.map((p) => p.valor), color: COLOR_ACTUAL, punteada: true },
          { nombre: 'Estrategia nueva', valores: e.seriePropuesta.map((p) => p.valor), color: COLOR_NUEVA },
        ],
        kpis,
      },
    });
  }

  // Volatilidad y perfil
  if (a?.volatilidad != null && b?.volatilidad != null && e.lectura.estado !== 'sin-volatilidad') {
    const max = Math.max(0.15, a.volatilidad * 1.15, b.volatilidad * 1.15);
    const lectura = lecturaDistribucion(e.lectura, e.alertar);
    const desviada = e.lectura.estado === 'no-coincide' && e.alertar;
    const perfilCliente =
      e.lectura.estado === 'coincide' || e.lectura.estado === 'no-coincide' ? e.lectura.perfil : null;
    out.push({
      id: 'volatilidad',
      antetitulo: 'Volatilidad y perfil',
      cifra: pctUno(b.volatilidad),
      titulo: `de volatilidad anual: se movería como un perfil ${nombrePerfilBanda(e.lectura.banda.perfil)}`,
      texto: `${lectura?.texto ?? ''} La estrategia actual tuvo ${pctUno(a.volatilidad)} (perfil ${nombrePerfilBanda(perfilDeVolatilidad(a.volatilidad).perfil)}) ${e.periodo}.`,
      ...(desviada ? { alerta: ALERTA_DESVIACION } : {}),
      nota: 'Volatilidad anual de la simulación, con la fórmula del Monitor. Bandas provisionales mientras Riesgos entrega las oficiales: conservador hasta 3 %, moderado de 3 % a 8,5 % y agresivo por encima. La volatilidad pasada no garantiza la futura.',
      grafica: {
        tipo: 'bandas',
        bandas: BANDAS_PERFIL.map((x) => ({
          etiqueta: x.etiqueta,
          desde: (x.desde / max) * 100,
          hasta: ((x.hasta ?? max) / max) * 100,
          cliente: x.perfil === perfilCliente,
        })),
        marcas: [
          { nombre: e.tituloHoy === 'Hoy' ? 'Estrategia actual' : e.tituloHoy, valor: pctUno(a.volatilidad), pos: (a.volatilidad / max) * 100, color: COLOR_ACTUAL },
          { nombre: 'Estrategia nueva', valor: pctUno(b.volatilidad), pos: (b.volatilidad / max) * 100, color: COLOR_NUEVA },
        ],
        ...(perfilCliente ? { notaCliente: `Perfil del cliente: ${nombrePerfilBanda(perfilCliente)}` } : {}),
      },
    });
  }

  // Cierre
  out.push({
    id: 'cierre',
    antetitulo: 'La decisión es del cliente',
    cifra: null,
    titulo: '¿Seguimos con la estrategia nueva?',
    texto: CIERRE_CAMINO[e.camino],
    nota: NOTA_LEGAL_RESUMEN,
    grafica: null,
  });
  return out;
}


/** Colores de los portafolios en la portada: la paleta de la librería en orden fijo; del séptimo en adelante, «Otros» */
const COLORES_PORTADA = [1, 2, 3, 4, 5, 6].map((n) => `var(--sk-charts-c0${n})`);
const COLOR_OTROS = 'var(--sk-charts-c07, #dddfd0)';

/**
 * La portada: cómo se reparte entre portafolios hoy y con la nueva (o los próximos aportes), en dos donas con los mismos colores.
 * Orden como en el monitor: primero los de hoy (de mayor a menor) y luego los que entran
 */
export function donasPortada(
  hoy: Pesos,
  nueva: Pesos,
  nombres: (id: string) => string,
  tituloA: string,
  tituloB: string,
  nHoy: number,
  nNueva: number,
): Grafica {
  const pct = (p: Pesos) => {
    const t = Object.values(p).reduce((a, v) => a + Math.max(0, v), 0);
    return (id: string) => (t > 0 ? (Math.max(0, p[id] ?? 0) / t) * 100 : 0);
  };
  const ph = pct(Object.fromEntries(Object.entries(hoy).map(([k, v]) => [k.toUpperCase(), v])));
  const pn = pct(Object.fromEntries(Object.entries(nueva).map(([k, v]) => [k.toUpperCase(), v])));
  const ids = [...new Set([...Object.keys(hoy), ...Object.keys(nueva)].map((k) => k.toUpperCase()))];
  const filas = ids
    .map((id) => ({ id, pctHoy: ph(id), pctDespues: pn(id) }))
    .filter((f) => f.pctHoy > 0 || f.pctDespues > 0);
  const orden = [
    ...filas.filter((f) => f.pctHoy > 0).sort((a, b) => b.pctHoy - a.pctHoy),
    ...filas.filter((f) => f.pctHoy <= 0).sort((a, b) => b.pctDespues - a.pctDespues),
  ];
  const visibles = orden.slice(0, COLORES_PORTADA.length);
  const resto = orden.slice(COLORES_PORTADA.length);
  const leyenda = visibles.map((f, i) => ({
    etiqueta: sinCodigo(nombres(f.id)),
    color: COLORES_PORTADA[i]!,
    a: f.pctHoy,
    b: f.pctDespues,
  }));
  if (resto.length)
    leyenda.push({
      etiqueta: 'Otros portafolios',
      color: COLOR_OTROS,
      a: resto.reduce((t, f) => t + f.pctHoy, 0),
      b: resto.reduce((t, f) => t + f.pctDespues, 0),
    });
  const seg = (lado: 'a' | 'b') =>
    leyenda.filter((l) => l[lado] > 0).map((l) => ({ etiqueta: l.etiqueta, pct: l[lado], color: l.color }));
  const n = (k: number) => `${entero.format(k)} ${k === 1 ? 'portafolio' : 'portafolios'}`;
  return {
    tipo: 'donas',
    donas: [
      { titulo: tituloA, detalle: n(nHoy), segmentos: seg('a') },
      { titulo: tituloB, detalle: n(nNueva), segmentos: seg('b') },
    ],
    leyenda,
  };
}
