import type { Bleed } from './contract';

// Active play is pinned to the whole screen. Its padding holds back the notch and home bar.
export interface Room {
  width: number;
  height: number;
  side: number;
  top: number;
  bottom: number;
}
/** The clear part of a pinned cabinet and the insets around it, in CSS pixels. */
export function room(outer: HTMLElement): Room {
  const style = getComputedStyle(outer);
  const inset = (edge: string) => parseFloat(style.getPropertyValue(`padding-${edge}`)) || 0;
  const side = inset('left'),
    top = inset('top'),
    bottom = inset('bottom');
  return {
    width: outer.clientWidth - 2 * side,
    height: outer.clientHeight - top - bottom,
    side,
    top,
    bottom,
  };
}
/** What floats over the top of a still picture: the shelf toolbar and, after the end, the result. */
export function shelves(el: HTMLElement) {
  const page = el.closest('.pp-room');
  return ['.pp-bar', '#outcome'].map((part) => page?.querySelector(part)).filter((part) => !!part);
}
/**
 * Where those end, in CSS pixels from the top of the screen. A phone game that is not running
 * keeps the whole screen and its scenery runs on under them. They count as one more inset:
 * the style sheets take it as `--safe-top`.
 */
export function shelfFoot(el: HTMLElement) {
  const feet = shelves(el).map((part) => part.getBoundingClientRect()).filter((box) => box.height).map((box) => box.bottom);
  return feet.length ? Math.ceil(Math.max(...feet) + 4) : 0;
}
/** Size a full-screen world: its field fills the clear part and its scenery runs on under the insets.
    Two backing pixels per field unit; `scale` is CSS pixels per field unit. */
export function spread(canvas: HTMLCanvasElement, width: number, height: number, r: Room, scale: number, bleed: Bleed) {
  bleed.side = r.side / scale;
  bleed.top = r.top / scale;
  bleed.bottom = r.bottom / scale;
  const w = 2 * Math.round(width + 2 * bleed.side),
    h = 2 * Math.round(height + bleed.top + bleed.bottom);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
}
