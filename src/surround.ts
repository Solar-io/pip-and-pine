import type { Outlook } from './contract';

type Ink = CanvasRenderingContext2D;

/** The same scatter every time: scenery must not shuffle on a pause, a turn of the phone or a reload. */
export function sow(seed: number) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
/** A flat wash over the whole screen, before anything is planted on it. */
export function ground(c: Ink, v: Outlook, ink: string | CanvasGradient) {
  c.fillStyle = ink;
  c.fillRect(v.left - 2, v.top - 2, v.right - v.left + 4, v.bottom - v.top + 4);
}
/** Let the scenery settle into shadow as it leaves the field, so the field stays the brightest place. */
export function dusk(c: Ink, v: Outlook, w: number, h: number, rgb: string, deep = 0.55) {
  const strips: [number, number, number, number, number, number, number, number][] = [
    [0, 0, 0, v.top, v.left - 2, v.top - 2, v.right - v.left + 4, 2 - v.top],
    [0, h, 0, v.bottom, v.left - 2, h, v.right - v.left + 4, v.bottom - h + 2],
    // Every strip runs the full length of its side, so the corners meet without a line.
    [0, 0, v.left, 0, v.left - 2, v.top - 2, 2 - v.left, v.bottom - v.top + 4],
    [w, 0, v.right, 0, w, v.top - 2, v.right - w + 2, v.bottom - v.top + 4],
  ];
  for (const [x0, y0, x1, y1, x, y, a, b] of strips) {
    if (a < 3 || b < 3) continue;
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(1, `rgba(${rgb},${deep})`);
    c.fillStyle = g;
    c.fillRect(x, y, a, b);
  }
}
/** A thin moon with nothing behind its dark side, so any sky shows through. */
export function crescent(c: Ink, x: number, y: number, r: number, ink: string, lean = -0.5) {
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  c.beginPath();
  c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
  c.bezierCurveTo(r * 0.72, r * 0.62, r * 0.72, -r * 0.62, 0, -r);
  c.fillStyle = ink;
  c.fill();
  c.restore();
}
/** Whether a point is clear of the field, with an optional margin. */
export const outside = (x: number, y: number, w: number, h: number, room = 0) =>
  x < -room || y < -room || x > w + room || y > h + room;
