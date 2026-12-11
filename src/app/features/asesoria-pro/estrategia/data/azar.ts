// Azar determinístico de los datos ficticios del journey: la misma semilla da siempre la misma curva, así que nada
// cambia al repintar ni entre sesiones. Son los mismos generadores del prototipo de diseño del laboratorio de Lovable
// (`semilla`, FNV-1a, y `aleatorio`, mulberry32) más una normal estándar para los choques diarios.

/** Semilla estable a partir de un texto (FNV-1a) */
export function semilla(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Generador pseudoaleatorio determinista (mulberry32): números en [0, 1) */
export function aleatorio(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normal estándar (Box-Muller) a partir de un generador uniforme */
export function normalDe(rnd: () => number): () => number {
  return () => {
    const u = Math.max(rnd(), 1e-12);
    const v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
}

/** Redondea a `decimales` cifras decimales */
export const redondear = (valor: number, decimales: number): number => {
  const f = 10 ** decimales;
  return Math.round(valor * f) / f;
};

/** Una huella hexadecimal estable de 64 caracteres (hace las veces del sha256 de un documento) */
export const huella = (texto: string): string =>
  Array.from({ length: 8 }, (_, i) => semilla(`${texto}:${i}`).toString(16).padStart(8, '0')).join(
    '',
  );
