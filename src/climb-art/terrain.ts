// Mountains, trees, clouds and water, cut from paper. Everything is placed by its own position in
// the world, never by where painting starts, so the field and the screen around it always meet.
import type { Outlook } from '../contract';
import { cut, halo, line, oval, placed, poly, rnd, wash, type Brush, type Ink, type Spot } from './ink';

/** Repeat along the world: `draw` gets the same spots whatever part of it is on screen. */
export function along(v: Outlook, step: number, reach: number, draw: (x: number, i: number) => void) {
  for (let i = Math.floor((v.left - reach) / step); i * step < v.right + reach; i++) draw(i * step, i);
}
export function band(c: Brush, v: Outlook, ink: Ink, top: number, bottom = v.bottom + 2) {
  if (bottom <= v.top || top >= v.bottom + 2) return;
  c.fillStyle = ink;
  c.fillRect(v.left - 2, top, v.right - v.left + 4, bottom - top);
}
/** The whole sky, from far above a phone's field down to the horizon. */
export function heaven(c: Brush, v: Outlook, stops: readonly [number, string][]) {
  const from = stops[0][0],
    to = stops.at(-1)![0],
    g = c.createLinearGradient(0, from, 0, to);
  for (const [y, ink] of stops) g.addColorStop((y - from) / (to - from), ink);
  band(c, v, g, v.top - 2);
}
export function stars(c: Brush, v: Outlook, below: number, ink = '#fff7d7', thin = 1) {
  const cell = 30;
  for (let row = Math.floor(v.top / cell); row * cell < below; row++)
    along(v, cell, cell, (x, i) => {
      const n = i * 131 + row,
        y = (row + rnd(n, 2)) * cell;
      // Fewer towards the horizon, where the light still is.
      if (y > below || rnd(n, 1) > thin * Math.min(1, (below - y) / 170 + 0.12)) return;
      const px = x + rnd(n, 3) * cell;
      oval(c, ink + 'c4', px, y, 0.5 + rnd(n, 4) * 0.8);
      if (rnd(n, 5) > 0.93) line(c, ink, 1, `M${px - 3} ${y}h6m-3 -4v8`);
    });
}
export function cloud(c: Brush, ink: string, light: string, x: number, y: number, scale: number) {
  placed(c, x, y, () => {
    cut(c, ink, 'M-28 8Q-10 -5 5 -4Q24 -30 49 -13Q62 -18 73 -7Q91 -8 100 0L156 5 112 6 118 8 49 8 7 13 22 8Z');
    cut(c, light, 'M21 -17Q39 -24 49 -13Q62 -18 73 -7Q91 -8 100 0L156 5 95 2Q83 -6 71 -4Q61 -14 48 -10Q35 -22 21 -17M69 13L138 12 96 15Z');
  }, scale, Math.abs(scale));
}
export type Rock = { dark: Ink; lit: Ink; snow?: string; ice?: string; scar: string; gleam?: string };
const steps = [0, 0.1, 0.2, 0.31, 0.43, 0.56, 0.7, 0.85, 1];
/** One faceted mountain: a lit face, a shaded face, a torn snow cap and a few chisel marks. */
export function mount(c: Brush, x: number, foot: number, w: number, h: number, r: Rock, salt: number, lit = -1, cap = 0.38) {
  const slope = (side: number): Spot[] =>
    steps.map((t, i) => {
      const wild = i && i < 8 ? 1 : 0;
      return [
        x + side * (w / 2) * (t ** 1.08 + wild * (rnd(i, salt + side * 7) - 0.5) * 0.07),
        foot - h * ((1 - t) ** 1.14 + wild * (rnd(i, salt + side * 3 + 40) - 0.4) * 0.05),
      ];
    });
  const near = slope(lit),
    far = slope(-lit);
  const spine = steps.map((t, i): Spot => [x - lit * w * (0.05 * Math.sin(t * 5 + salt) + (i ? (i % 2 ? 0.03 : -0.02) : 0)), foot - h * (1 - t)]);
  poly(c, r.dark, [...[...near].reverse(), ...far.slice(1)]);
  poly(c, r.lit, [...near, ...[...spine].reverse()]);
  // Chisel marks run with the slope on both faces.
  for (let k = 0; k < 7; k++) {
    const side = k % 2 ? lit : -lit,
      t = 0.26 + rnd(k, salt + 11) * 0.5,
      q = 0.15 + rnd(k, salt + 12) * 0.6,
      px = x + side * (w / 2) * t * q,
      py = foot - h * (1 - t),
      len = h * (0.12 + rnd(k, salt + 13) * 0.2),
      dx = side * (w / h) * 0.34;
    poly(c, side === lit ? r.scar : (r.gleam ?? r.scar), [[px, py], [px + dx * len, py + len], [px + dx * len * 0.5 - side * w * 0.014, py + len * 0.7]]);
  }
  if (!r.snow) return;
  for (const [edge, side, ink] of [[near, lit, r.snow], [far, -lit, r.ice ?? r.snow]] as const) {
    const reach = side === lit ? cap : cap * 0.8,
      top = edge.filter((_, i) => steps[i] <= reach),
      [ex, ey] = top.at(-1)!,
      k = top.length - 1,
      [mx, my] = spine[k];
    const hem: Spot[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      hem.push([ex + (mx - ex) * t, ey + (my - ey) * t + (i % 2 ? h * (0.05 + rnd(i, salt + side) * 0.11) : -h * 0.015)]);
    }
    poly(c, ink, [...top, ...hem, ...spine.slice(0, k + 1).reverse()]);
  }
}
/** A long broken skyline, for the furthest range. */
export function skyline(c: Brush, v: Outlook, ink: Ink, y: number, rise: number, step: number, salt: number, foot = y + 120) {
  const spots: Spot[] = [];
  along(v, step, step * 2, (x, i) => {
    spots.push([x, y - (i % 2 ? rise * (0.45 + rnd(i, salt) * 0.55) : rise * rnd(i, salt) * 0.4)]);
    spots.push([x + step * (0.35 + rnd(i, salt + 1) * 0.3), y - rise * (0.2 + rnd(i, salt + 2) * 0.35)]);
  });
  poly(c, ink, [[spots[0][0], foot], ...spots, [spots.at(-1)![0], foot]]);
}
export function fir(c: Brush, x: number, y: number, h: number, ink: string, light?: string) {
  placed(c, x, y, () => {
    cut(c, ink, 'M-2 0L-1 -24 -21 -17 -18 -22 -27 -20 -13 -37 -17 -36 -12 -42 -22 -39 -11 -54 -18 -51 -9 -64 -12 -62 -6 -74 -10 -71 0 -100 10 -72 7 -74 14 -60 10 -63 18 -49 11 -53 21 -37 16 -39 25 -26 13 -31 28 -16 17 -19 19 -16 2 -22 2 0Z');
    if (light) cut(c, light, 'M0 -100L-1 -82 -6 -76ZM-3 -74L-2 -67 -11 -62ZM-6 -59L-4 -54 -17 -51ZM-5 -51L-9 -44 -21 -39ZM-8 -37L-12 -27 -25 -21Z');
  }, h / 100);
}
/** A fir bowed under snow. */
export function snowFir(c: Brush, x: number, y: number, h: number, ink: string, snow: string) {
  placed(c, x, y, () => {
    cut(c, ink, 'M-3 0L-2 -14 -28 -9 -17 -34 -23 -32 -12 -54 -17 -53 -8 -73 -11 -72 0 -100 11 -72 8 -73 17 -53 12 -54 23 -32 17 -34 28 -9 2 -14 3 0Z');
    cut(c, snow, 'M0 -100L-10 -73 -5 -77 -1 -70 4 -76 9 -72ZM-9 -70L-16 -54 -10 -58 -5 -50 0 -57 6 -51 11 -58 16 -54 8 -70 2 -65ZM-13 -51L-22 -33 -14 -38 -8 -28 -1 -37 7 -29 14 -38 22 -33 13 -51 4 -44ZM-18 -31L-27 -11 -17 -17 -8 -10 0 -17 9 -11 17 -17 27 -11 18 -31 6 -23Z');
  }, h / 100);
}
/** Burnt to a pole. */
export function snag(c: Brush, x: number, y: number, h: number, ink: string, light?: string) {
  placed(c, x, y, () => {
    cut(c, ink, 'M-3 0L-2 -31 -17 -40 -15 -42 -2 -36 -1.500 -58 -11 -68 -9 -69 -1 -62 0 -100 1.500 -70 12 -82 13 -80 2 -65 2 -44 19 -56 20 -54 2.500 -38 4 0Z');
    if (light) line(c, light, 1.6, 'M-1.500 -4L-0.500 -60M-1 -36L-14 -41');
  }, h / 100);
}
/** A round-headed tree for the warm peaks: a pale trunk under three heaps of leaves. */
export function leafy(c: Brush, x: number, y: number, h: number, inks: readonly [string, string, string], salt = 0, trunk = '#e9d9bd') {
  placed(c, x, y, () => {
    line(c, trunk, 5, 'M0 0L-1 -50M-1 -34L-13 -52M0 -40L12 -58');
    for (const [k, ink] of inks.entries())
      for (const [px, py, r] of [[-15, -53, 17], [14, -57, 18], [-3, -76, 20], [2, -50, 16]])
        oval(c, ink, px - k * 3.4 + rnd(px, salt) * 4, py - k * 3.6, r * (1 - k * 0.27));
  }, h / 100);
}
export const wood = (
  c: Brush, v: Outlook, y: (x: number, i: number) => number, h: number, step: number, salt: number,
  tree: (x: number, y: number, h: number, i: number) => void,
) => along(v, step, h, (x, i) => tree(x + (rnd(i, salt) - 0.5) * step * 0.8, y(x, i), h * (0.68 + rnd(i, salt + 1) * 0.55), i));
/** A sea of cloud: a lit crest over a flat bank that runs down out of sight. */
export function puffs(c: Brush, v: Outlook, y: number, r: number, ink: string, light: string, salt: number, foot = v.bottom + 2, fade?: string) {
  const step = r * 1.12;
  const crest = (dx: number, dy: number, color: Ink, k = 1) => {
    c.fillStyle = color;
    c.beginPath();
    along(v, step, r * 2, (x, i) => {
      const s = r * (0.62 + rnd(i, salt) * 0.6) * k,
        px = x + (rnd(i, salt + 1) - 0.5) * step * 0.6 + dx,
        py = y + rnd(i, salt + 2) * r * 0.36 + dy;
      c.moveTo(px + s, py);
      c.arc(px, py, s, 0, Math.PI * 2);
    });
    c.fill();
  };
  crest(-r * 0.07, -r * 0.13, light);
  crest(0, 0, ink);
  band(c, v, fade ? wash(c, y, foot, ink, fade) : ink, y, foot);
  // A few curls of shade keep the bank from reading as fog.
  along(v, step * 2.3, r * 2, (x, i) => {
    const px = x + rnd(i, salt + 5) * step,
      py = y + r * (0.25 + rnd(i, salt + 6) * 0.35);
    line(c, light, Math.max(1, r * 0.045), `M${px} ${py}q${r * 0.3} ${-r * 0.32} ${r * 0.62} 0q${r * 0.12} ${-r * 0.16} ${r * 0.34} -1`);
  });
}
export function orb(c: Brush, x: number, y: number, r: number, disc: string, rim: string, glow: string, spread = 2.9) {
  halo(c, x, y, r * spread, glow);
  for (let i = 1; i <= 3; i++) {
    c.strokeStyle = disc + '4d';
    c.lineWidth = i === 1 ? 2 : 0.75;
    c.beginPath();
    c.arc(x, y, r + i * i * 2.8, 0, Math.PI * 2);
    c.stroke();
  }
  oval(c, wash(c, y - r, y + r, disc, disc, rim), x, y, r);
}
/** Falling water: a bright sheet with darker threads, and spray where it lands. */
export function fall(c: Brush, x: number, top: number, bottom: number, w: number, salt: number) {
  const h = bottom - top;
  cut(c, wash(c, top, bottom, '#f6fffb', '#bfeef0', '#eafffb'),
    `M${x - w * 0.34} ${top}Q${x - w * 0.5} ${top + h * 0.3} ${x - w * 0.56} ${bottom}H${x + w * 0.6}Q${x + w * 0.44} ${top + h * 0.3} ${x + w * 0.36} ${top}Z`);
  for (let i = 0; i < w / 2.6; i++) {
    const px = x + (rnd(i, salt) - 0.5) * w * 0.8,
      py = top + rnd(i, salt + 1) * h * 0.7;
    line(c, i % 3 ? '#6ec3cf9c' : '#ffffffd8', 1 + rnd(i, salt + 2) * 1.5, `M${px} ${py}q${(px - x) * 0.1} ${h * 0.12} ${(px - x) * 0.16} ${h * (0.12 + rnd(i, salt + 3) * 0.2)}`);
  }
  for (let i = 0; i < 9; i++) oval(c, i % 2 ? '#e8fffbb8' : '#ffffffd0', x + (i / 8 - 0.5) * w * 1.7, bottom + rnd(i, salt + 4) * 7, w * (0.13 + rnd(i, salt + 5) * 0.12));
}
/** A flat-topped tower of layered stone. */
export function mesa(c: Brush, x: number, foot: number, w: number, h: number, inks: { rock: string; lit: string; band: string; top: string }, salt: number, lit = 1) {
  const a = w * 0.5,
    n = (i: number) => (rnd(i, salt) - 0.5) * w * 0.05;
  const left: Spot[] = [[x - a * 1.5, foot], [x - a * 1.02, foot - h * 0.36], [x - a * 0.94 + n(1), foot - h * 0.42], [x - a * 0.9 + n(2), foot - h * 0.8], [x - a * 0.8, foot - h * 0.84], [x - a * 0.76, foot - h]];
  const right: Spot[] = [[x + a * 0.74, foot - h * 0.985], [x + a * 0.8, foot - h * 0.8], [x + a * 0.92 + n(3), foot - h * 0.76], [x + a * 0.95 + n(4), foot - h * 0.4], [x + a * 1.04, foot - h * 0.34], [x + a * 1.55, foot]];
  poly(c, inks.rock, [...left, ...right]);
  const side = lit > 0 ? right : [...left].reverse();
  poly(c, inks.lit, [...side, [x + lit * a * 0.72, foot], [x + lit * a * 0.42, foot - h * 0.34], [x + lit * a * 0.5, foot - h * 0.7], [x + lit * a * 0.38, foot - h * 0.99]]);
  for (const t of [0.9, 0.72, 0.6, 0.47]) {
    const half = a * (t > 0.8 ? 0.8 : 0.93);
    line(c, inks.band, h * 0.018 + 1, `M${x - half} ${foot - h * t}l${half * 0.5} ${h * 0.012} ${half * 0.6} ${-h * 0.018} ${half * 0.86} ${h * 0.01}`);
  }
  for (let i = 0; i < 5; i++) line(c, inks.band, 1.2, `M${x + (rnd(i, salt + 3) - 0.5) * w * 0.78} ${foot - h * (0.76 - rnd(i, salt + 4) * 0.12)}l${n(i)} ${h * 0.24}`);
  poly(c, inks.top, [left.at(-1)!, right[0], [x + a * 0.76, foot - h * 0.95], [x - a * 0.78, foot - h * 0.955]]);
}
/** A lone pillar with a garden on its head, for the peaks that stand in cloud. */
export function pillar(c: Brush, x: number, foot: number, w: number, h: number, inks: { rock: Ink; lit: string; crack: string; tree: string; glow?: string }, salt: number) {
  const a = w / 2,
    top = foot - h;
  poly(c, inks.rock, [
    [x - a * 1.2, foot], [x - a * 0.86, foot - h * 0.42], [x - a * 0.98, foot - h * 0.6], [x - a * 0.72, top + h * 0.08], [x - a * 0.4, top],
    [x + a * 0.36, top + 2], [x + a * 0.8, top + h * 0.1], [x + a * 0.76, foot - h * 0.55], [x + a * 0.96, foot - h * 0.38], [x + a * 1.2, foot],
  ]);
  poly(c, inks.lit, [[x - a * 0.72, top + h * 0.08], [x - a * 0.4, top], [x - a * 0.08, top + 1], [x - a * 0.34, top + h * 0.2], [x - a * 0.26, foot - h * 0.5], [x - a * 0.5, foot - h * 0.2], [x - a * 0.86, foot - h * 0.42], [x - a * 0.98, foot - h * 0.6]]);
  for (let i = 0; i < 4; i++) line(c, inks.crack, 1.4, `M${x + (rnd(i, salt) - 0.35) * w * 0.7} ${top + h * (0.14 + rnd(i, salt + 1) * 0.3)}l${(rnd(i, salt + 2) - 0.5) * 7} ${h * 0.13} ${(rnd(i, salt + 3) - 0.5) * 9} ${h * 0.12}`);
  for (let i = 0; i < 5; i++) fir(c, x + (i / 4 - 0.5) * w * 0.72, top + 3 + Math.abs(i - 2) * 2, h * 0.1 + 11 + rnd(i, salt + 4) * 13, inks.tree);
}
/** A cluster of standing ice. */
export function spires(c: Brush, x: number, foot: number, w: number, h: number, inks: readonly [string, string, string], salt: number) {
  const n = 5;
  for (const i of [0, 4, 1, 3, 2]) {
    const px = x + (i / (n - 1) - 0.5) * w,
      ph = h * (0.45 + (1 - Math.abs(i - 2) / 2) * 0.45 + rnd(i, salt) * 0.14),
      a = w * (0.13 + rnd(i, salt + 1) * 0.05),
      tip = px + (i - 2) * w * 0.05;
    poly(c, inks[0], [[px - a, foot], [px - a * 0.8, foot - ph * 0.62], [tip, foot - ph], [px + a * 0.86, foot - ph * 0.56], [px + a, foot]]);
    poly(c, inks[1], [[px - a, foot], [px - a * 0.8, foot - ph * 0.62], [tip, foot - ph], [px - a * 0.1, foot - ph * 0.5], [px - a * 0.2, foot]]);
    line(c, inks[2], 1.3, `M${tip} ${foot - ph}L${px - a * 0.1} ${foot - ph * 0.5}l${-a * 0.1} ${ph * 0.42}`);
  }
}
/** Looking down past the last bridge: each row is nearer, bigger and darker. */
export function below(
  c: Brush, v: Outlook, inks: readonly string[], mist: string,
  tree: (x: number, y: number, h: number, ink: string, k: number, i: number) => void,
) {
  const from = 606;
  if (v.bottom <= 622) return;
  band(c, v, wash(c, from, from + 260, inks[1], inks.at(-1)!), from);
  inks.forEach((ink, k) => {
    const base = 700 + k * 62,
      h = 84 + k * 32,
      step = 25 + k * 8;
    if (base - h > v.bottom) return;
    band(c, v, wash(c, base - h * 0.95, base - h * 0.2, mist + '00', mist + (k < 2 ? '30' : '16')), base - h * 0.95, base);
    along(v, step, h, (x, i) => tree(x + rnd(i, 71 + k) * step, base + rnd(i, 81 + k) * 16, h * (0.72 + rnd(i, 91 + k) * 0.5), ink, k, i));
    band(c, v, ink, base - 3);
  });
}
/** Someone else is out tonight. */
export function tent(c: Brush, x: number, y: number, glow: string, ground: string) {
  halo(c, x, y - 6, 58, glow + '8c');
  cut(c, ground, `M${x - 34} ${y + 4}L${x - 13} ${y - 24} ${x + 8} ${y + 4}Z`);
  cut(c, '#d8663e', `M${x - 30} ${y + 2}L${x - 13} ${y - 21} ${x - 7} ${y + 2}Z`);
  cut(c, '#ffd98a', `M${x + 15} ${y + 3}Q${x + 13} ${y - 6} ${x + 19} ${y - 13}Q${x + 27} ${y - 4} ${x + 23} ${y + 3}Z`);
  line(c, ground, 3, `M${x + 11} ${y + 4}h16`);
}
