// The press Thunderbell's pictures are pulled on: one pen, one ink, and the few cuts and marks
// that every figure, stage and effect is made of.
export const { abs, acos, atan2, ceil, cos, exp, floor, hypot, max, min, PI, pow, round, sin, sqrt } = Math;
export const TAU = PI * 2;
export const clamp = (v: number, low = 0, high = 1) => max(low, min(high, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const loop = (v: number, span: number) => ((v % span) + span) % span;
export const ease = (k: number) => k * k * (3 - 2 * k);
export const snap = (k: number) => 1 - pow(1 - k, 4);
// Stable scatter: the same number for the same place, every time.
export const grain = (i: number) => {
  const f = sin(i * 92.83 + 17.1) * 4318.13;
  return f - floor(f);
};

export type Brush = CanvasRenderingContext2D;
export type Ink = string | CanvasGradient;
export type Paint = readonly [body: string, shade: string, light: string];

export const INK = '#2c1320', PAPER = '#fff3d6', GOLD = '#ffc83d', STRAW = '#ffe58f', EMBER = '#ff7a2b';

// ── The press ───────────────────────────────────────────────────────────────
// Tests run without a page. There is nothing to print on there, so nothing is printed.
export const press = typeof document !== 'undefined' && typeof Path2D !== 'undefined';

export let g: Brush; // whatever is being drawn on
export let inking = false; // first pull of a figure: only its heavy outline
export let unit = 1; // world units per drawing unit; heads and coats are drawn four times life size
export let lit: 1 | -1 = -1; // which side the lamp is on, in the drawing's own left and right
export let ground = 0; // where the floor is under the figure, so that long ribbons lie on it
export let edition = ''; // whose palette
export let res = 3; // device pixels per world unit, rounded to a step so that a moving camera reuses prints

interface Pen { g: Brush; inking: boolean; unit: number; lit: 1 | -1; ground: number; res: number; edition: string }
// Other files read the pen as it is; this is how they set it down somewhere else.
export function pen(to: Partial<Pen>) {
  ({ g = g, inking = inking, unit = unit, lit = lit, ground = ground, res = res, edition = edition } = to);
}

export const KEY = 2.5; // heavy outline beyond the edge, world units
export const LINE = 1.35; // lines inside the figure, world units

export function sheet(w: number, h: number) {
  const s = document.createElement('canvas');
  s.width = max(1, ceil(w));
  s.height = max(1, ceil(h));
  return s;
}
export const zoomOf = (c: Brush) => {
  const m = c.getTransform();
  return max(0.2, hypot(m.a, m.b));
};
export const step = (z: number, top = 5) => {
  for (const s of [1, 1.5, 2, 2.5, 3, 4, 5, 6.5, 8]) if (s >= z * 0.94) return min(top, s);
  return top;
};

export const paths = new Map<string, Path2D>();
export function P(d: string) {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
}
export function inks(a: string, b: string, k: number) {
  const u = parseInt(a.slice(1, 7), 16), v = parseInt(b.slice(1, 7), 16);
  let out = 0;
  for (const s of [16, 8, 0]) out |= round(mix((u >> s) & 255, (v >> s) & 255, k)) << s;
  return '#' + (out >>> 0).toString(16).padStart(6, '0');
}
export const fade = (ink: string, k: number) => ink.slice(0, 7) + round(clamp(k) * 255).toString(16).padStart(2, '0');
export const dims = new Map<Paint, Paint>();
// The same cloth on the far side of the body.
export function dim(p: Paint): Paint {
  let d = dims.get(p);
  if (!d) dims.set(p, (d = [inks(p[0], p[1], 0.55), inks(p[1], INK, 0.3), inks(p[0], p[1], 0.1)]));
  return d;
}

export function at(x: number, y: number, angle: number, sx: number, sy: number, draw: () => void) {
  g.save();
  g.translate(x, y);
  if (angle) g.rotate(angle);
  if (sx !== 1 || sy !== 1) g.scale(sx, sy);
  draw();
  g.restore();
}
export function cut(ink: Ink, d: string | Path2D, edge = 0) {
  if (inking) return;
  const p = typeof d === 'string' ? P(d) : d;
  g.fillStyle = ink;
  g.fill(p);
  if (edge) {
    g.lineWidth = edge;
    g.strokeStyle = INK;
    g.stroke(p);
  }
}
export function line(ink: Ink, w: number, ...pts: number[]) {
  if (inking) return;
  g.lineWidth = w;
  g.strokeStyle = ink;
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.stroke();
}
export function curve(ink: Ink, w: number, d: string) {
  if (inking) return;
  g.lineWidth = w;
  g.strokeStyle = ink;
  g.stroke(P(d));
}
export function oval(ink: Ink, x: number, y: number, rx: number, ry = rx, edge = 0, turn = 0) {
  if (inking) return;
  g.fillStyle = ink;
  g.beginPath();
  g.ellipse(x, y, max(0, rx), max(0, ry), turn, 0, TAU);
  g.fill();
  if (edge) {
    g.lineWidth = edge;
    g.strokeStyle = INK;
    g.stroke();
  }
}
export function wash(top: number, bottom: number, ...colors: string[]) {
  const w = g.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => w.addColorStop(i / (colors.length - 1), color));
  return w;
}

export const AROUND = 'M-3000-3000H3000V3000H-3000Z';
// A lit solid, for shapes that keep their form: body, a crescent of shade on the side away from
// the lamp, a crescent of light towards it, key line.
export function solid(p: Paint, d: string, s = 9, w = LINE / unit) {
  const q = P(d);
  if (inking) return heavy(q);
  g.fillStyle = p[0];
  g.fill(q);
  g.save();
  g.clip(q);
  const rim = (dx: number, dy: number, ink: string) => {
    g.save();
    g.translate(dx, dy);
    g.fillStyle = ink;
    g.fill(P(AROUND + d), 'evenodd');
    g.restore();
  };
  rim(lit * s, -s * 0.75, p[1]);
  rim(-lit * (s * 0.3 + w * 0.5), s * 0.34 + w * 0.5, p[2]);
  g.restore();
  g.lineWidth = w;
  g.strokeStyle = INK;
  g.stroke(q);
}
export function heavy(q: Path2D) {
  g.lineWidth = (KEY * 2) / unit;
  g.strokeStyle = g.fillStyle = INK;
  g.stroke(q);
  g.fill(q);
}
export function ring(p: Paint, x: number, y: number, r: number, w = LINE / unit) {
  if (inking) {
    const q = new Path2D();
    q.arc(x, y, r, 0, TAU);
    return heavy(q);
  }
  oval(p[1], x, y, r);
  oval(p[0], x + lit * r * 0.13, y - r * 0.12, r * 0.86);
  oval(p[2], x + lit * r * 0.4, y - r * 0.42, r * 0.24);
  g.lineWidth = w;
  g.strokeStyle = INK;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.stroke();
}

// A run of rounded bone: x, y, r, x, y, r… One outline round the lot, however it bends.
export function tube(p: Paint, ...pts: number[]) {
  const q = new Path2D();
  for (let i = 0; i + 5 < pts.length; i += 3) {
    const [x0, y0, r0, x1, y1, r1] = pts.slice(i, i + 6);
    const a = atan2(y1 - y0, x1 - x0), b = acos(clamp((r0 - r1) / max(0.01, hypot(x1 - x0, y1 - y0)), -1, 1));
    q.moveTo(x0 + cos(a + b) * r0, y0 + sin(a + b) * r0);
    q.arc(x0, y0, r0, a + b, a - b + TAU);
    q.arc(x1, y1, r1, a - b, a + b);
    q.closePath();
  }
  if (inking) return heavy(q);
  g.lineWidth = (LINE * 2) / unit;
  g.strokeStyle = INK;
  g.stroke(q);
  g.fillStyle = p[1];
  g.fill(q);
  const w = max(...pts.filter((_, i) => i % 3 === 2));
  g.save();
  g.clip(q);
  g.translate(lit * w * 0.4, -w * 0.34);
  g.fillStyle = p[0];
  g.fill(q);
  g.restore();
  // One stripe of light down the lamp side.
  g.strokeStyle = p[2];
  for (let i = 0; i + 5 < pts.length; i += 3) {
    const [x0, y0, r0, x1, y1, r1] = pts.slice(i, i + 6);
    const d = max(0.01, hypot(x1 - x0, y1 - y0));
    let nx = -(y1 - y0) / d, ny = (x1 - x0) / d;
    if (nx * lit * 0.62 - ny * 0.78 < 0) (nx = -nx), (ny = -ny);
    g.lineWidth = min(r0, r1) * 0.3;
    g.beginPath();
    g.moveTo(mix(x0, x1, 0.12) + nx * r0 * 0.52, mix(y0, y1, 0.12) + ny * r0 * 0.52);
    g.lineTo(mix(x0, x1, 0.86) + nx * r1 * 0.52, mix(y0, y1, 0.86) + ny * r1 * 0.52);
    g.stroke();
  }
}

// Loose cloth: a closed curve through a handful of moving points. Corners are marked with `true`.
export type Dot = readonly [x: number, y: number, corner?: boolean];
export function blob(pts: readonly Dot[]) {
  const q = new Path2D(), n = pts.length;
  const mid = (a: Dot, b: Dot) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
  const [sx, sy] = mid(pts[n - 1], pts[0]);
  q.moveTo(sx, sy);
  for (let i = 0; i < n; i++) {
    const a = pts[i], [mx, my] = mid(a, pts[(i + 1) % n]);
    if (a[2]) q.lineTo(a[0], a[1]), q.lineTo(mx, my);
    else q.quadraticCurveTo(a[0], a[1], mx, my);
  }
  q.closePath();
  return q;
}
// Folds are drawn from the top of the cloth to the hem, inside it.
export function cloth(p: Paint, pts: readonly Dot[], folds: number[][] = [], hem = 0, trim = p[2]) {
  const q = blob(pts);
  if (inking) return heavy(q);
  g.lineWidth = (LINE * 2) / unit;
  g.strokeStyle = INK;
  g.stroke(q);
  g.fillStyle = p[1];
  g.fill(q);
  g.save();
  g.clip(q);
  g.translate(lit * 2.6, -1);
  g.fillStyle = p[0];
  g.fill(q);
  g.translate(-lit * 2.6, 1);
  for (const f of folds) {
    // Each fold is a wedge: nothing at the waist, wide at the hem.
    const [x0, y0, x1, y1, w] = f;
    g.fillStyle = p[1];
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(mix(x0, x1, 0.6) - w * 0.4, mix(y0, y1, 0.5), x1 - w / 2, y1 + 3);
    g.lineTo(x1 + w / 2, y1 + 3);
    g.fill();
  }
  if (hem) {
    g.lineWidth = hem * 2;
    g.strokeStyle = trim;
    g.stroke(q);
  }
  g.restore();
}

// A streamer: leaves (x, y) along `a`, sinks under its own weight, and ripples.
export function ribbon(p: Paint, x: number, y: number, a: number, len: number, w: number, t: number, wave = 5, sag = 0, speed = 7, fork = 0.35) {
  const n = 9, ca = cos(a), sa = sin(a), c: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, k = sin(t * speed - u * 5.6) * wave * u;
    let py = y + sa * len * u + ca * k + sag * u * u, px = x + ca * len * u - sa * k;
    if (py > ground - 1.5) px -= (py - ground + 1.5) * 0.8, py = ground - 1.5 - abs(sin(i * 1.3 + t * 2)) * 1.2;
    c.push(px, py);
  }
  const q = new Path2D(), left: number[] = [], right: number[] = [];
  for (let i = 0; i <= n; i++) {
    const j = max(0, i - 1), k = min(n, i + 1), dx = c[k * 2] - c[j * 2], dy = c[k * 2 + 1] - c[j * 2 + 1], d = max(0.01, hypot(dx, dy));
    const r = (w / 2) * (0.7 + 0.5 * sin((i / n) * PI * 0.8)) * (1 + 0.24 * sin(t * speed - i * 1.4));
    left.push(c[i * 2] - (dy / d) * r, c[i * 2 + 1] + (dx / d) * r);
    right.push(c[i * 2] + (dy / d) * r, c[i * 2 + 1] - (dx / d) * r);
  }
  q.moveTo(left[0], left[1]);
  for (let i = 1; i <= n; i++) q.lineTo(left[i * 2], left[i * 2 + 1]);
  q.lineTo(mix(c[n * 2], c[n * 2 - 2], fork * 2), mix(c[n * 2 + 1], c[n * 2 - 1], fork * 2));
  for (let i = n; i >= 0; i--) q.lineTo(right[i * 2], right[i * 2 + 1]);
  q.closePath();
  if (inking) return heavy(q);
  g.lineWidth = LINE * 2;
  g.strokeStyle = INK;
  g.stroke(q);
  g.fillStyle = p[0];
  g.fill(q);
  // Where it turns over you see the back of it.
  g.save();
  g.clip(q);
  for (let i = 1; i < n; i++) {
    const f = cos(t * speed - (i / n) * 5.6);
    if (f > 0.1) line(p[1], w * 1.2 * f, c[i * 2 - 2], c[i * 2 - 1], c[i * 2], c[i * 2 + 1]);
    else if (f < -0.5) line(p[2], w * 0.34, c[i * 2 - 2], c[i * 2 - 1], c[i * 2], c[i * 2 + 1]);
  }
  g.restore();
}

// A tail of hair: heavier than ribbon, and it comes to three points.
export function mane(p: Paint, x: number, y: number, a: number, len: number, w: number, t: number, sag = 0) {
  const pt = (k: number, s: number, corner = false): Dot => {
    const m = sin(t * 3.4 - k * 3) * k * len * 0.07;
    return [x + cos(a) * len * k - sin(a) * (s * w + m), min(ground + 1 + s * 1.5, y + sin(a) * len * k + cos(a) * (s * w + m) + sag * k * k), corner];
  };
  cloth(p, [pt(0, -0.32), pt(0.22, -0.62), pt(0.6, -0.68), pt(0.95, -0.42, true), pt(0.76, -0.12), pt(1.04, 0.1, true), pt(0.74, 0.26), pt(0.84, 0.62, true), pt(0.46, 0.6), pt(0.16, 0.5), pt(0, 0.3)]);
  const b = pt(0.12, 0.22), d = pt(0.5, 0.36), e = pt(0.14, -0.2), f = pt(0.62, -0.34);
  line(p[2], w * 0.13, b[0], b[1], d[0], d[1]);
  line(p[2], w * 0.1, e[0], e[1], f[0], f[1]);
}

// Rigid parts are printed once per size and stamped from then on. `hull` is the outline,
// `box` what to print, both four times life size about the joint.
export const prints = new Map<string, HTMLCanvasElement>();
export type Box = readonly [x: number, y: number, w: number, h: number];
export function stamp(key: string, box: Box, hull: readonly string[], draw: () => void, scale = 0.25) {
  const wasUnit = unit;
  unit *= scale;
  g.save();
  g.scale(scale, scale);
  if (inking) for (const d of hull) heavy(P(d));
  else {
    const name = `${edition}|${key}|${lit}|${res}|${scale}`, k = res * scale;
    let s = prints.get(name);
    if (!s) {
      s = sheet(box[2] * k, box[3] * k);
      const was = g;
      g = s.getContext('2d')!;
      g.lineJoin = g.lineCap = 'round';
      g.scale(k, k);
      g.translate(-box[0], -box[1]);
      draw();
      g = was;
      if (prints.size > 900) prints.clear();
      prints.set(name, s);
    }
    g.drawImage(s, box[0], box[1], s.width / k, s.height / k);
  }
  g.restore();
  unit = wasUnit;
}
// A soft round light, printed once per colour.
export const lights = new Map<string, HTMLCanvasElement>();
export function halo(ink: string, x: number, y: number, r: number, k = 1) {
  if (inking || r <= 0 || k <= 0) return;
  let s = lights.get(ink);
  if (!s) {
    s = sheet(96, 96);
    const c = s.getContext('2d')!, w = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    w.addColorStop(0, fade(ink, 1));
    w.addColorStop(0.3, fade(ink, 0.5));
    w.addColorStop(0.65, fade(ink, 0.13));
    w.addColorStop(1, fade(ink, 0));
    c.fillStyle = w;
    c.fillRect(0, 0, 96, 96);
    lights.set(ink, s);
  }
  const was = g.globalAlpha;
  g.globalAlpha = was * clamp(k);
  g.drawImage(s, x - r, y - r, r * 2, r * 2);
  g.globalAlpha = was;
}
export const STAR = 'M0-10C.7-2.4 2.4-.7 10 0 2.4 .7 .7 2.4 0 10-.7 2.4-2.4 .7-10 0-2.4-.7-.7-2.4 0-10Z';
export const glint = (x: number, y: number, r: number, ink = '#fffbe2', turn = 0) => at(x, y, turn, r / 10, r / 10, () => cut(ink, STAR));

// Cut out and inked, like anything else that can touch you.
export function pop(ink: Ink, q: Path2D, edge = 2) {
  g.lineWidth = edge * 2;
  g.strokeStyle = INK;
  g.stroke(q);
  g.fillStyle = ink;
  g.fill(q);
}
export function starburst(n: number, r: number, dip: number, seed = 0, turn = 0) {
  const q = new Path2D();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU + turn, k = i % 2 ? dip : r * (0.74 + grain(i * 3 + seed) * 0.42);
    q[i ? 'lineTo' : 'moveTo'](cos(a) * k, sin(a) * k);
  }
  q.closePath();
  return q;
}
export const disc = (x: number, y: number, r: number) => {
  const q = new Path2D();
  q.arc(x, y, max(0, r), 0, TAU);
  return q;
};
// Several soft lumps sharing one outline.
export function puff(ink: string, lit0: string, lumps: readonly (readonly [number, number, number])[], edge = 1.8) {
  g.fillStyle = INK;
  g.beginPath();
  for (const [x, y, r] of lumps) if (r > 0) g.moveTo(x + r + edge, y), g.arc(x, y, r + edge, 0, TAU);
  g.fill();
  g.fillStyle = ink;
  g.beginPath();
  for (const [x, y, r] of lumps) if (r > 0) g.moveTo(x + r, y), g.arc(x, y, r, 0, TAU);
  g.fill();
  g.fillStyle = lit0;
  g.beginPath();
  for (const [x, y, r] of lumps) if (r > 1) g.moveTo(x + r * 0.4, y - r * 0.3), g.arc(x - r * 0.12, y - r * 0.24, r * 0.56, 0, TAU);
  g.fill();
}
export const CONFETTI = ['#ffc83d', '#e2476f', '#6fcfba', '#fff3d6', '#f08434', '#34768e'];

export function bee(x: number, y: number, s: number, t: number, face = 1) {
  at(x, y, 0, s * face, s, () => {
    const f = sin(t * 70) * 0.5;
    oval('#ffffffc4', -0.6, -3.6, 1.7, 3.2, 0.5, -0.5 + f * 0.6);
    oval('#ffffffc4', 1.4, -3.6, 1.7, 3.2, 0.5, 0.4 + f * 0.6);
    oval(INK, 0, 0, 4.4, 3.3);
    oval(GOLD, 0, 0, 3.6, 2.5);
    line(INK, 1.3, -1.2, -2.4, -1.2, 2.4);
    line(INK, 1.3, 1, -2.4, 1, 2.4);
    oval(INK, 3.4, -0.2, 1.5);
  });
}
export const STAR5 = 'M0-10L2.9-3.6 9.8-3 4.6 1.6 6.2 8.4 0 4.8-6.2 8.4-4.6 1.6-9.8-3-2.9-3.6Z';
export function hex(ink: string, x: number, y: number, r: number) {
  g.fillStyle = ink;
  g.beginPath();
  for (let i = 0; i < 6; i++) g.lineTo(x + sin((i * PI) / 3) * r, y + cos((i * PI) / 3) * r);
  g.fill();
}
export const leaf = (ink: string, x: number, y: number, r: number, a: number) => at(x, y, a, r / 10, r / 10, () => cut(ink, 'M0-10Q8-2 0 10-8-2 0-10Z'));
// A set piece: outline and colours pulled together, once per size, and stamped from then on.
export function prop(key: string, box: Box, hull: readonly string[], draw: () => void, scale = 1) {
  if (inking) return stamp(key, box, hull, draw, scale);
  const was = { res, edition, lit, unit };
  pen({ res: step(zoomOf(g)), edition: 'prop', lit: 1, unit: 1 });
  stamp(key, box, [], () => {
    pen({ inking: true });
    for (const d of hull) heavy(P(d));
    pen({ inking: false });
    draw();
  }, scale);
  pen(was);
}
// Inked on both sides: a line that something could be hung from.
export function cord(ink: Ink, w: number, q: Path2D, edge = 2) {
  g.lineWidth = w + edge * 2;
  g.strokeStyle = INK;
  g.stroke(q);
  g.lineWidth = w;
  g.strokeStyle = ink;
  g.stroke(q);
}
// 0 until `from`, 1 from `to`, smooth between.
export const over = (p: number, from: number, to: number) => ease(clamp((p - from) / (to - from)));
// Arrives, goes a little too far, and settles.
export const spring = (k: number, wobble = 2.4) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - exp(-k * 5.4) * cos(k * wobble * TAU));
