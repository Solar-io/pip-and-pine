import { inks } from './printmaking';

// Short-lived prints, not a particle history. Save the origin so that even a killing
// shot and a paused, reloaded board show the actual impact, not the next target.
type Print = { x: number; y: number; ink: number; age: number };
export type Prints = { prints?: Print[] };
const colors = ['#ffcf57', '#92faff', '#ff7353', '#ffc9fa', '#fff6bc'];
export function validPrints(s: Prints) {
  return (
    s.prints === undefined ||
    (Array.isArray(s.prints) &&
      s.prints.length <= 12 &&
      s.prints.every(
        (p) =>
          p &&
          Number.isFinite(p.age) &&
          p.age >= 0 &&
          p.age <= 0.52 &&
          Number.isInteger(p.ink) &&
          p.ink >= 0 &&
          p.ink < colors.length &&
          Number.isFinite(p.x) &&
          Math.abs(p.x) <= 700 &&
          Number.isFinite(p.y) &&
          Math.abs(p.y) <= 640,
      ))
  );
}
export function splash(s: Prints, x: number, y: number, ink: number) {
  const list = (s.prints ??= []);
  if (list.length === 12) list.shift();
  const print = { x, y, ink, age: 0 };
  list.push(print);
  return print;
}
// Marks that a shot still on its way will draw where it lands. Not part of a save.
const carried = new WeakSet<Print>();
export const carry = (print: Print) => void carried.add(print);
export function fade(s: Prints, dt: number) {
  if (s.prints?.length) s.prints = s.prints.filter((p) => (p.age += dt) < 0.52);
}
export const quiet = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export function sparks(c: CanvasRenderingContext2D, s: Prints) {
  if (!s.prints?.length) return;
  const { beam, star, path } = inks(c);
  const still = quiet();
  c.save();
  for (const print of s.prints) {
    if (carried.has(print)) continue;
    const { x, y, ink, age } = print;
    const t = age / 0.52,
      spread = still ? 22 : 10 + 31 * t,
      color = colors[ink];
    c.globalAlpha = 1 - t * t;
    beam(x, y, spread + 10, color + '88');
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        dx = Math.cos(a),
        dy = Math.sin(a),
        r = spread * (1 - (i % 3) * 0.16);
      const u = x + r * dx,
        v = y + r * dy;
      if (i % 2) star(u, v, 8 - i * 0.4, '#fff9cc');
      else
        path(color, [
          u - 3 * dy,
          v + 3 * dx,
          u + dx * 9,
          v + dy * 9,
          u + 3 * dy,
          v - 3 * dx,
          u - 4 * dx,
          v - 4 * dy,
        ]);
    }
  }
  c.restore();
}
