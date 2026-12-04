/**
 * Trae a la vista lo que la modal de Pipeline le mostró al asesor (y, si se pide, le pone el foco). Solo actúa si el
 * elemento se ve: la ficha tiene versiones de escritorio y de móvil del mismo contenido.
 */
export function mostrarGuia(el: HTMLElement | undefined, enfocar = false): void {
  if (!el || el.offsetParent === null) return;
  const quieto = el.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches ?? true;
  el.scrollIntoView({ block: 'center', inline: 'center', behavior: quieto ? 'auto' : 'smooth' });
  if (enfocar) el.focus({ preventScroll: true });
}
