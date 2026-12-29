import { grain, type Brush, type Ink } from '../../runner/ink';
export { cut, glow, grain, line, oval, poly, wash, type Brush, type Ink } from '../../runner/ink';

// Tall Water is pulled like a screenprint: few inks, crisp knife edges, stippled shade.
export const coal = '#0e2a30',
  cream = '#fff3d3',
  gold = '#ffc94f',
  red = '#ff5635';
export const tau = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** A run of repeatable numbers, so that a scene is cut the same way every time. */
export function dice(seed: number) {
  let i = seed * 97;
  return (a = 0, b = 1) => a + (b - a) * grain(++i);
}
export function mix(a: string, b: string, t: number) {
  const n = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t).toString(16).padStart(2, '0')).join('');
}
/** Two hexadecimal digits of opacity. */
export const veil = (t: number) => Math.round(clamp(t) * 255).toString(16).padStart(2, '0');

export function at(c: Brush, x: number, y: number, angle: number, sx: number, draw: () => void, sy = Math.abs(sx)) {
  c.save();
  c.translate(x, y);
  if (angle) c.rotate(angle);
  c.scale(sx, sy);
  draw();
  c.restore();
}
/** Fill the ground under a skyline sampled every `step` units. */
export function ground(c: Brush, ink: Ink, a: number, b: number, foot: number, step: number, y: (x: number) => number) {
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(a, foot);
  for (let x = a; x < b; x += step) c.lineTo(x, y(x));
  c.lineTo(b, y(b));
  c.lineTo(b, foot);
  c.fill();
}
/** Dots that thin out across a band: the print's only way to blend two inks. */
export function stipple(c: Brush, ink: string, a: number, b: number, top: number, foot: number, roll: () => number, density = 1) {
  c.fillStyle = ink;
  c.beginPath();
  const n = ((b - a) * (foot - top) * density) / 90;
  for (let i = 0; i < n; i++) {
    const t = roll() ** 1.7,
      x = a + roll() * (b - a),
      y = top + t * (foot - top),
      r = 0.5 + (1 - t) * 1.1;
    c.moveTo(x + r, y);
    c.arc(x, y, r, 0, tau);
  }
  c.fill();
}
/** A tapered stalk or arm, bent through a middle point. */
export function limb(c: Brush, ink: Ink, x: number, y: number, mx: number, my: number, tx: number, ty: number, width: number, tip = 0.4) {
  const d = Math.hypot(tx - x, ty - y) || 1,
    nx = (-(ty - y) / d) * width * 0.5,
    ny = ((tx - x) / d) * width * 0.5;
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(x - nx, y - ny);
  c.quadraticCurveTo(mx - nx * 0.8, my - ny * 0.8, tx - nx * tip, ty - ny * tip);
  c.lineTo(tx + nx * tip, ty + ny * tip);
  c.quadraticCurveTo(mx + nx * 0.8, my + ny * 0.8, x + nx, y + ny);
  c.fill();
}
