/**
 * El nombre de un portafolio como se lee en Monitor: Contigo lo trae con el prefijo del producto y el código del fondo
 * («FPV Bonos Colombia Plus / FPV_ColBonoPlus»); aquí queda «Bonos Colombia Plus». El nombre de Contigo se guarda
 * aparte (para buscar), nunca se pierde.
 */

/** Sin el código del fondo (lo que va después de «/»), sin «FPV» ni «FVP», con espacios en vez de guiones bajos */
export function nombreSimple(nombre: string): string {
  const simple = (nombre.split('/')[0] ?? '')
    .replace(/_/g, ' ')
    .replace(/\b(FPV|FVP)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–·]+|[\s\-–·]+$/g, '')
    .trim();
  return simple || nombre.replace(/\s+/g, ' ').trim();
}
