// Geometría de la torta de «En qué está invertido» (DonaComposicion de Wealth Navigator, que la dibuja con recharts):
// las mismas medidas y la misma forma de cada tajada que el Pie de recharts con innerRadius 64 %, outerRadius 96 %,
// desde las 12 en el sentido del reloj, 1,5° entre tajadas y esquinas de 4 px. Sin dependencias de la interfaz.

/** Lado del cuadro de la torta: el viewBox es de 0 a LADO_DONA (en pantalla se escala al ancho del contenedor) */
export const LADO_DONA = 260;
/** El margen que recharts deja alrededor (5 px) define el radio máximo */
const MARGEN = 5;
const CENTRO = LADO_DONA / 2;
const RADIO_MAX = (LADO_DONA - 2 * MARGEN) / 2;
export const RADIO_EXTERNO = RADIO_MAX * 0.96;
export const RADIO_INTERNO = RADIO_MAX * 0.64;
const ESQUINA = 4;
const SEPARACION = 1.5;
const INICIO = 90;
const FIN = -270;

const RAD = Math.PI / 180;
const signo = (v: number) => (v === 0 ? 0 : v > 0 ? 1 : -1);
const n = (v: number) => Math.round(v * 1000) / 1000;

interface Punto {
  x: number;
  y: number;
}

const polar = (r: number, angulo: number): Punto => ({
  x: CENTRO + Math.cos(-RAD * angulo) * r,
  y: CENTRO + Math.sin(-RAD * angulo) * r,
});
const xy = (p: Punto) => `${n(p.x)},${n(p.y)}`;

/** Una tajada: sus ángulos (grados, como recharts) */
export interface AngulosTajada {
  inicio: number;
  fin: number;
}

/**
 * Los ángulos de cada tajada para unos valores (todos positivos), como Pie.getComposedData de recharts. `avance` (0 a 1)
 * es la animación de entrada: cada tajada crece desde cero a la vez que las demás.
 */
export function angulosDona(valores: readonly number[], avance = 1): AngulosTajada[] {
  const suma = valores.reduce((t, v) => t + v, 0);
  if (!(suma > 0)) return [];
  const conValor = valores.filter((v) => v !== 0).length;
  const separacion = valores.length > 1 ? SEPARACION : 0;
  const delta = FIN - INICIO;
  const total = Math.abs(delta) - conValor * separacion;
  const s = signo(delta);
  const finales: AngulosTajada[] = [];
  for (const [i, v] of valores.entries()) {
    const inicio = i ? finales[i - 1]!.fin + s * separacion * (v !== 0 ? 1 : 0) : INICIO;
    finales.push({ inicio, fin: inicio + s * (v / suma) * total });
  }
  if (avance >= 1) return finales;
  // La animación de recharts: cada tajada empieza donde terminó la anterior y crece en proporción
  let actual = INICIO;
  return finales.map((t, i) => {
    const inicio = actual + (i > 0 ? s * separacion : 0);
    const fin = inicio + (t.fin - t.inicio) * avance;
    actual = fin;
    return { inicio, fin };
  });
}

function tangente(
  radio: number,
  angulo: number,
  sentido: number,
  externa: boolean,
): { circulo: Punto; linea: Punto; theta: number } {
  const radioCentro = ESQUINA * (externa ? 1 : -1) + radio;
  const theta = Math.asin(ESQUINA / radioCentro) / RAD;
  const anguloCentro = angulo + sentido * theta;
  return {
    circulo: polar(radio, anguloCentro),
    linea: polar(radioCentro * Math.cos(theta * RAD), angulo),
    theta,
  };
}

/** La tajada sin esquinas redondeadas (también la torta de una sola parte, que da la vuelta completa) */
function tajadaSimple({ inicio, fin }: AngulosTajada): string {
  const angulo = signo(fin - inicio) * Math.min(Math.abs(fin - inicio), 359.999);
  const finReal = inicio + angulo;
  const grande = +(Math.abs(angulo) > 180);
  const ext = `${RADIO_EXTERNO},${RADIO_EXTERNO}`;
  const int = `${RADIO_INTERNO},${RADIO_INTERNO}`;
  return (
    `M ${xy(polar(RADIO_EXTERNO, inicio))} A ${ext},0,${grande},${+(inicio > finReal)},${xy(polar(RADIO_EXTERNO, finReal))} ` +
    `L ${xy(polar(RADIO_INTERNO, finReal))} A ${int},0,${grande},${+(inicio <= finReal)},${xy(polar(RADIO_INTERNO, inicio))} Z`
  );
}

/** El `d` de una tajada de la torta, con sus esquinas redondeadas (Sector de recharts) */
export function rutaTajada(t: AngulosTajada): string {
  if (t.inicio === t.fin) return '';
  if (Math.abs(t.inicio - t.fin) >= 360) return tajadaSimple(t);
  const s = signo(t.fin - t.inicio);
  const ei = tangente(RADIO_EXTERNO, t.inicio, s, false);
  const ef = tangente(RADIO_EXTERNO, t.fin, -s, false);
  const arcoExterno = Math.abs(t.inicio - t.fin) - ei.theta - ef.theta;
  if (arcoExterno < 0) return tajadaSimple(t);
  const ii = tangente(RADIO_INTERNO, t.inicio, s, true);
  const iF = tangente(RADIO_INTERNO, t.fin, -s, true);
  const arcoInterno = Math.abs(t.inicio - t.fin) - ii.theta - iF.theta;
  const e = `${ESQUINA},${ESQUINA},0,0,${+(s < 0)}`;
  return (
    `M ${xy(ei.linea)} A${e},${xy(ei.circulo)} ` +
    `A${RADIO_EXTERNO},${RADIO_EXTERNO},0,${+(arcoExterno > 180)},${+(s < 0)},${xy(ef.circulo)} ` +
    `A${e},${xy(ef.linea)} ` +
    `L${xy(iF.linea)} A${e},${xy(iF.circulo)} ` +
    `A${RADIO_INTERNO},${RADIO_INTERNO},0,${+(arcoInterno > 180)},${+(s > 0)},${xy(ii.circulo)} ` +
    `A${e},${xy(ii.linea)}Z`
  );
}
