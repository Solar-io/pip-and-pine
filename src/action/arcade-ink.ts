import { box, bursts, ivory, oval, type Ink, type Scene } from './kit';

// Keep visual clocks separate from the simulation: warnings and hit boxes never drift apart.
export const still = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export function impacts(c: Ink, s: Scene) {
  if (!still()) bursts(c, s);
  else for (const f of s.fx) oval(c, f.x, f.y, 14, 14, 'transparent', f.hot ? '#ff8657' : '#88fff1', 3);
}
export function legend(c: Ink, x: number, y: number, text: string, color = ivory, w = 220) {
  c.save();
  box(c, x - w / 2, y - 15, w, 30, 14, '#071c32de');
  c.font = 'bold 18px system-ui,sans-serif';
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y + 1, w - 12);
  c.restore();
}
